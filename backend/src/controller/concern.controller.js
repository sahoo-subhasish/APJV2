import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { uploadOnCloudinary } from "../utils/cloudinary.js";
import { Concern } from "../models/concern.model.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import {
    sendConcernNotificationToCommittee,
    sendConcernStatusNotification
} from "../utils/sendNotification.js";

const createConcern = asyncHandler(async (req, res) => {
    const { subject, complaint, isAnonymous } = req.body

    if (
        [subject, complaint].some((field) => !field?.trim())
    ) {
        throw new ApiError(400, "All the fields are required")
    }

    const normalizedSubject = subject.trim().toLowerCase();
    const anonymousFlag =
        normalizedSubject === "antiragging" &&
        (isAnonymous === true || isAnonymous === "true");

    let imageLocalPath;
    if (req.file?.path) {
        imageLocalPath = req.file.path
    }

    const image = await uploadOnCloudinary(imageLocalPath);

    if (imageLocalPath && !image) throw new ApiError(500, "Image upload failed")

    const concern = await Concern.create({
        studentId: req.student._id,
        complaint,
        subject: normalizedSubject,
        image: image?.url || "",
        isAnonymous: anonymousFlag
    })

    if (!concern) {
        throw new ApiError(500, "Failed to create a concern")
    }

    try {
        const subjectLabel = concern.subject.charAt(0).toUpperCase() + concern.subject.slice(1);
        const snippet = complaint.trim().length > 120
            ? `${complaint.trim().slice(0, 117)}...`
            : complaint.trim();

        await sendConcernNotificationToCommittee(
            concern.subject,
            `New ${subjectLabel} Concern`,
            snippet,
            {
                type: "concern",
                concernId: concern._id.toString(),
                subject: concern.subject
            },
            req.student._id
        );
    } catch (err) {
        console.error("Concern committee notification failed:", err);
    }

    return res
        .status(200)
        .json(
            new ApiResponse(200, concern, "Concern created Successfully")
        )
})

const resolveOrReject = asyncHandler(async (req, res) => {
    const { status } = req.params;
    const isCommitteeMember = Boolean(req.student && req.student.role !== "general");
    const isAdmin = req.admin?.role === "warden";

    if (!status?.trim() || !["rejected", "resolved"].includes(status?.trim().toLowerCase())) {
        throw new ApiError(400, "Invalid status request")
    }

    if (!isCommitteeMember && !isAdmin) {
        throw new ApiError(403, "Only committee members and wardens can resolve or reject concerns");
    }

    if (isCommitteeMember && !isAdmin && req.student.role !== "general-secretary") {
        const assignedSubjects = (req.student.committeeSubjects || []).map((s) => s.toLowerCase());
        if (!assignedSubjects.includes(String(req.concern.subject).toLowerCase())) {
            throw new ApiError(403, `Only the ${req.concern.subject} committee members can resolve or reject this concern`);
        }
    }

    if (req.concern.status === "resolved" || req.concern.status === "rejected") {
        throw new ApiError(400, `Concern is already ${req.concern.status}`);
    }

    if (req.concern.status === "forwarded" && !isAdmin) {
        throw new ApiError(403, "Only admins can resolve or reject forwarded concerns");
    }


    const updatedConcern = await Concern.findByIdAndUpdate(
        req.concern._id,
        {
            $set: {
                status: status?.trim().toLowerCase()
            }
        },
        {
            new: true
        }
    )

    try {
        await sendConcernStatusNotification(
            req.concern.studentId,
            updatedConcern.status,
            updatedConcern.subject,
            updatedConcern._id
        );
    } catch (err) {
        console.error("Concern status notification failed:", err);
    }

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                updatedConcern,
                `Status updated to ${status}`
            )
        )

})

export {
    createConcern,
    resolveOrReject
};