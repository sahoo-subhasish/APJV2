import { messaging } from "./firebase.js";
import { Student } from "../models/student.model.js";

const BATCH_SIZE = 500;
const INVALID_TOKEN_CODES = new Set([
    "messaging/registration-token-not-registered",
    "messaging/invalid-registration-token"
]);

const sendMessNotification = async (title, body, data = {}) => {
    const students = await Student.find(
        {
            fcmToken: {
                $ne: null
            },
            present: true
        }
    ).select("fcmToken");

    const tokens = [...new Set(students.map((s) => s.fcmToken).filter(Boolean))];
    if (!tokens.length) return

    const stringData = Object.fromEntries(
        Object.entries(data).map(([k, v]) => [k, String(v)])
    );

    const badTokens = [];

    for (let i = 0; i < tokens.length; i += BATCH_SIZE) {
        const chunk = tokens.slice(i, i + BATCH_SIZE);

        const messages = chunk.map((token) => ({
            token,
            notification: { title, body },
            data: stringData
        }));

        const response = await messaging.sendEach(messages);

        response.responses.forEach((res, idx) => {
            if (!res.success && INVALID_TOKEN_CODES.has(res.error?.code)) {
                badTokens.push(chunk[idx])
            }
        })

    }

    if (badTokens.length) {
        await Student.updateMany(
            { fcmToken: { $in: badTokens } },
            { $set: { fcmToken: null } }
        );
    }
}

export { sendMessNotification }