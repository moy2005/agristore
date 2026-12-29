import mongoose from "mongoose"; 

const userSchema = new mongoose.Schema(
    {
        realName: {
            type: String, 
            required: true, 
            trim: true, 
        },
        lastName: {
            type: String, 
            required: true,
            trim: true,
        },
        email: {
            type: String,
            required: true,
            trim: true,
            lowercase: true,
            unique: true,
        },
        phoneNumber: {
            type: String, 
            required: true, 
            trim: true, 
        },
        // Hash bcrypt; nunca se devuelve salvo que se pida con .select('+password')
        password: {
            type: String,
            required: true,
            select: false,
        },
        isVerified: {
            type: Boolean,
            default: false
        },
        verificationCode: {
            type: String,
            default: null,
            select: false,
        },
        verificationCodeExpires: {
            type: Date,
            default: null
        }, 
        role: {
            type: String,
            enum: ["admin", "cliente"],
            default: "cliente", 
            required: true
        },
        // Qué versión de los términos aceptó al registrarse y cuándo. Vacío si la cuenta la creó un administrador
        terminos: {
            version: String,
            fecha: Date,
        },
    },
    {
        timestamps: true, 
    }
);


// Ningún campo sensible sale en las respuestas JSON (incluido populate('user'))
userSchema.set('toJSON', {
    transform: (doc, ret) => {
        delete ret.password;
        delete ret.secretWord; // cuentas anteriores a `npm run db:migrar`
        delete ret.verificationCode;
        delete ret.verificationCodeExpires;
        delete ret.__v;
        return ret;
    },
});

export default mongoose.model('User', userSchema);

