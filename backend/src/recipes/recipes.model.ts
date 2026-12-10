import { model, Schema } from 'mongoose';
import { User } from '../users/users.model.ts';

const ingredientSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    quantity: {
      type: Number,
      required: true,
      validate: {
        validator: (value: number) => value > 0,
        message: 'Quantity must be greater than zero'
      }
    },
    unit: { type: String, trim: true }
  },
  { _id: false, id: false }
);

const recipeSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    ingredients: {
      type: [ingredientSchema],
      validate: {
        validator: (value: unknown[]) => value.length > 0,
        message: 'Add at least one ingredient'
      }
    },
    steps: {
      type: [{ type: String, required: true, trim: true }],
      validate: {
        validator: (value: unknown[]) => value.length > 0,
        message: 'Add at least one step'
      }
    },
    isPublic: { type: Boolean, default: false },
    // Referencing the model (not the string 'User') makes sure it is registered before populate.
    owner: { type: Schema.Types.ObjectId, ref: User, required: true }
  },
  {
    timestamps: true,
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

recipeSchema.index({ owner: 1, createdAt: -1 });
recipeSchema.index({ isPublic: 1, createdAt: -1 });

export const Recipe = model('Recipe', recipeSchema);
