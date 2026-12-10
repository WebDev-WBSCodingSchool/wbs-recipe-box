import { model, Schema } from 'mongoose';

const userSchema = new Schema(
  {
    name: String,
    email: String
  },
  {
    collection: 'user',
    toJSON: {
      virtuals: true,
      versionKey: false,
      transform: (_doc, ret: Record<string, unknown>) => {
        delete ret._id;
        return ret;
      }
    }
  }
);

export const User = model('User', userSchema);
