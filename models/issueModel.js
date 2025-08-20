const mongoose = require("mongoose");
const { Schema } = mongoose;

const IssueSchema = new Schema({
  // timestamps: true,
  title: {
    type: String,
    required: true,
    maxlength: 15,
  },
  description: {
    type: String,
    required: true,
    validate: {
      validator: function (v) {
        return v.trim().split(/\s+/).length <= 150;
      },
      message: "Description must be at most 150 words.",
    },
  },

  status: {
    type: String,
    enum: ["open", "closed"],
    default: "open",
  },
  repository: {
    type: Schema.Types.ObjectId,
    ref: "Repository",
    required: true,
  },
  owner: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
});

const Issue = mongoose.model("Issue", IssueSchema);
module.exports = Issue;
