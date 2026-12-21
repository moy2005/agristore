import mongoose from "mongoose";

const marcaSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, unique: true, trim: true, maxlength: 80 },
        description: { type: String, trim: true, maxlength: 1000 }
    },
    {
        timestamps: true,
    }
);

export default mongoose.model('Marca', marcaSchema);
