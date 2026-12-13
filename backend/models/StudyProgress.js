import mongoose from "mongoose";

const studyProgressSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            unique: true
        },
        completedTopics: {
            type: [String],
            default: []
        },
        quizScore: {
            type: Number,
            min: 0,
            max: 100,
            default: 0
        },
        streak: {
            type: Number,
            min: 0,
            default: 0
        },
        lastStudyDate: {
            type: String,
            default: ""
        }
    },
    {
        timestamps: true
    }
);

const StudyProgress = mongoose.model("StudyProgress", studyProgressSchema);
export default StudyProgress;
