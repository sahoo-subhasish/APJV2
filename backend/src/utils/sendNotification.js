import { messaging } from "./firebase.js";
import { Student } from "../models/student.model.js";

const BATCH_SIZE = 500;
const INVALID_TOKEN_CODES = new Set([
    "messaging/registration-token-not-registered",
    "messaging/invalid-registration-token"
]);

const sendNotificationToStudents = async (studentFilter, title, body, data = {}) => {
    const students = await Student.find({
        ...studentFilter,
        fcmToken: {
            $ne: null
        }
    }).select("fcmToken");

    const tokens = [...new Set(students.map((s) => s.fcmToken).filter(Boolean))];
    if (!tokens.length) return;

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
                badTokens.push(chunk[idx]);
            }
        });
    }

    if (badTokens.length) {
        await Student.updateMany(
            { fcmToken: { $in: badTokens } },
            { $set: { fcmToken: null } }
        );
    }
};

const sendMessNotification = async (title, body, data = {}) => {
    return sendNotificationToStudents({}, title, body, data);
};

const sendConcernNotificationToCommittee = async (subject, title, body, data = {}, excludeStudentId = null) => {
    const filter = {
        $or: [
            {
                role: "committee-member",
                committeeSubjects: String(subject).toLowerCase()
            },
            {
                role: "general-secretary"
            }
        ]
    };
    if (excludeStudentId) {
        filter._id = { $ne: excludeStudentId };
    }
    return sendNotificationToStudents(filter, title, body, data);
};

const sendConcernStatusNotification = async (studentId, status, subject, concernId) => {
    if (!studentId) return;
    const subjectLabel = subject
        ? subject.charAt(0).toUpperCase() + subject.slice(1)
        : "Hostel";

    const titleMap = {
        forwarded: `${subjectLabel} Concern Forwarded`,
        resolved: `${subjectLabel} Concern Resolved`,
        rejected: `${subjectLabel} Concern Rejected`
    };
    const bodyMap = {
        forwarded: `Your ${subjectLabel.toLowerCase()} concern has been forwarded to the warden.`,
        resolved: `Your ${subjectLabel.toLowerCase()} concern has been resolved.`,
        rejected: `Your ${subjectLabel.toLowerCase()} concern has been rejected.`
    };

    const title = titleMap[status] || `${subjectLabel} Concern Updated`;
    const body = bodyMap[status] || `Your concern status changed to ${status}.`;

    return sendNotificationToStudents(
        { _id: studentId },
        title,
        body,
        {
            type: "concern",
            concernId: String(concernId),
            subject: String(subject || ""),
            status: String(status)
        }
    );
};

export {
    sendMessNotification,
    sendConcernNotificationToCommittee,
    sendConcernStatusNotification,
    sendNotificationToStudents
};
