const mongoose = require("mongoose");
const { Schema } = mongoose;

const UserActivitySchema = new Schema({
  userId: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  date: {
    type: String, // Format: YYYY-MM-DD
    required: true,
  },
  count: {
    type: Number,
    default: 1,
  },
});

UserActivitySchema.index({ userId: 1, date: 1 }, { unique: true });

const UserActivity = mongoose.model("UserActivity", UserActivitySchema);
module.exports = UserActivity;
