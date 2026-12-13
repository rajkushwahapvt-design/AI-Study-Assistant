import mongoose from "mongoose";

const aiContentCacheSchema = new mongoose.Schema(
    {
        cacheKey: {
            type: String,
            required: true,
            unique: true
        },
        payload: {
            type: mongoose.Schema.Types.Mixed,
            required: true
        },
        expiresAt: {
            type: Date,
            required: true
        }
    },
    {
        timestamps: true
    }
);

aiContentCacheSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const AiContentCache = mongoose.model("AiContentCache", aiContentCacheSchema);
export default AiContentCache;
