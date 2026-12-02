import { Schema, model, Document } from 'mongoose';

export interface IRevokedToken extends Document {
    token: string;
    expiresAt: Date;
}

const RevokedTokenSchema = new Schema<IRevokedToken>({
    token: {
        type: String,
        required: true,
        unique: true,
        index: true,
    }, 
    expiresAt: {
        type: Date,
        required: true,
        index: { expires: 0 } // MongoDB automatically deletes the document when expiresAt is reached
    },
});

export const RevokedToken = model<IRevokedToken>('RevokedToken', RevokedTokenSchema);