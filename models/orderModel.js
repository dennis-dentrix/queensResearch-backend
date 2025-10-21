const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, "Each order must have a title"],
  },
  postedBy: {
    type: mongoose.Schema.ObjectId,
    ref: "User",
    required: [true, "An order must be posted by somebody"],
  },
  postedAt: {
    type: Date,
    // required: true,
  },
  files: {
    type: [String],
  },
  assignedWriter: {
    type: mongoose.Schema.ObjectId,
    ref: "User",
  },
  orderAssigned: {
    type: Boolean,
  },
});

// QUERY MIDDLEWARE
orderSchema.pre(/^find/, function (next) {
  this.populate({
    path: "postedBy",
    select: "-__v -passwordChangedAt -password",
  }).populate({
    path: "assignedWriter",
    select: "name, email, phone",
  });
  next();
});

const Order = mongoose.model("Order", orderSchema);

module.exports = Order;
