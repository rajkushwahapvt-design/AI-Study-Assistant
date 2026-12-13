import mongoose from "mongoose";

const studyHistorySchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },
        featureType: {
            type: String,
            enum: ["tutor", "notes", "quiz", "flashcards", "planner", "summary"],
            required: true
        },
        subject: {
            type: String,
            required: true,
            trim: true,
            maxlength: 40
        },
        topic: {
            type: String,
            required: true,
            trim: true,
            maxlength: 150
        },
        content: {
            type: String,
            required: true,
            maxlength: 50000
        }
    },
    {
        timestamps: true
    }
);

studyHistorySchema.index({ userId: 1, createdAt: -1 });

const StudyHistory = mongoose.model("StudyHistory", studyHistorySchema);
export default StudyHistory;
