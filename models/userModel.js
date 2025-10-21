const mongoose = require("mongoose");
const validator = require("express-validator");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, "A user must have a name"],
  },
  email: {
    type: String,
    required: [true, "A user must have a name"],
    unique: true,
    lowercase: true,
  },
  phone: {
    type: String,
    required: [true, "Each user must have a phone number"],
  },
  role: {
    type: String,
    required: [true, "Define user role"],
    enum: ["admin", "writer"],
    default: "writer",
  },
  password: {
    type: String,
    required: [true, "A user must have a password"],
    minLength: 8,
    select: false,
  },
  passwordConfirm: {
    type: String,
    validate: {
      validator: function (el) {
        return el == this.password;
      },
      message: "Passwords do not match",
    },
  },
});

userSchema.pre("save", async function (next) {
  // console.log(this);
  this.password = await bcrypt.hash(this.password, 12);
  this.passwordConfirm = undefined;

  next();
});

const User = mongoose.model("User", userSchema);
module.exports = User;
