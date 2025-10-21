const Order = require("../models/orderModel");
const AppError = require("../utils/appError");
const catchAsync = require("../utils/catchAsync");

const fs = require("fs");
const path = require("path");

exports.createOrder = catchAsync(async (req, res, next) => {
  // Check for uploaded files and create an array of URLs
  const fileUrls = req.files
    ? req.files.map((file) => `/uploads/${file.filename}`)
    : [];

  try {
    // console.log(req.body);
    const newOrder = await Order.create({
      title: req.body.title,
      postedBy: req.user._id,
      postedAt: req.body.postedAt || new Date(),
      assignedWriter: req.user._id,
      files: fileUrls,
    });

    res.status(201).json({
      status: "success",
      data: {
        order: newOrder,
      },
    });
  } catch (error) {
    // If an error occurs, delete all uploaded files
    if (req.files && req.files.length > 0) {
      req.files.forEach((file) => {
        fs.unlink(file.path, (err) => {
          if (err) console.error("Failed to delete file:", err);
        });
      });
      console.log("All files deleted due to an error.");
    }
    // Pass the error to the global error handler
    next(error);
  }
});

exports.updateOrder = catchAsync(async (req, res, next) => {
  let { deleteFiles } = req.body;
  // console.log(deleteFiles);
  let newFileUrls = [];

  // Parse the deleteFiles string into an array
  if (typeof deleteFiles === "string") {
    try {
      deleteFiles = JSON.parse(deleteFiles);
    } catch (e) {
      deleteFiles = []; // Set to empty array if parsing fails
    }
  }

  // Check for new files and get their URLs
  if (req.files && req.files.length > 0) {
    newFileUrls = req.files.map((file) => `/uploads/${file.filename}`);
  }

  try {
    // 1. Find the current order to get its existing files
    const existingOrder = await Order.findById(req.params.id);
    if (!existingOrder) {
      // If order not found, clean up any newly uploaded files
      if (req.files && req.files.length > 0) {
        req.files.forEach((file) => fs.unlinkSync(file.path));
      }
      return next(new AppError("No order found with that ID", 404));
    }

    // 2. Prepare the final list of files (existing + new - deleted)
    let updatedFiles = existingOrder.files;
    if (newFileUrls.length > 0) {
      updatedFiles = updatedFiles.concat(newFileUrls);
    }

    // Handle file deletions
    if (deleteFiles && deleteFiles.length > 0) {
      deleteFiles.forEach((fileUrl) => {
        const filePath = path.join(__dirname, "..", fileUrl);
        // Remove the file from the filesystem
        fs.unlink(filePath, (err) => {
          if (err) console.error("Failed to delete old file:", err);
        });
        // Remove the URL from the array
        updatedFiles = updatedFiles.filter((url) => url !== fileUrl);
      });
    }

    // 3. Update the database
    const updatedOrder = await Order.findByIdAndUpdate(
      req.params.id,
      {
        ...req.body,
        files: updatedFiles,
      },
      {
        new: true,
        runValidators: true,
      }
    );

    res.status(200).json({
      status: "success",
      data: {
        order: updatedOrder,
      },
    });
  } catch (error) {
    // If an error occurs, delete any newly uploaded files to rollback
    if (req.files && req.files.length > 0) {
      req.files.forEach((file) => {
        fs.unlink(file.path, (err) => {
          if (err) console.error("Failed to delete file:", err);
        });
      });
    }
    next(error);
  }
});

exports.getOrders = catchAsync(async (req, res) => {
  const order = await Order.find(req.body);
  // console.log(order);
  res.status(201).json({
    status: "sucess",
    results: order.length,
    data: order,
  });
});

exports.getOrder = catchAsync(async (req, res, next) => {
  const order = await Order.findById(req.params.id);

  if (!order) {
    return next(new AppError("The order can not be found.", 404));
  }

  res.status(200).json({
    status: "success",
    data: {
      order,
    },
  });

  // DO NOT call next() after sending a response
});

exports.deleteOrder = catchAsync(async (req, res) => {
  const order = await Order.findByIdAndDelete(req.params.id);

  res.status(201).json({
    status: "sucess",
    data: null,
  });
});

exports.acceptOrder = catchAsync(async (req, res, next) => {
  // Only users with role 'writer' can accept
  if (req.user.role !== "writer") {
    return next(new AppError("Only writers can accept orders", 403));
  }

  const { orderId } = req.params;

  // Optionally: prevent re-assignment if already taken
  const order = await Order.findById(orderId);
  if (!order) {
    return next(new AppError("Order not found", 404));
  }
  if (order.assignedWriter) {
    return next(new AppError("This order is already assigned", 400));
  }

  // Assign the logged-in writer
  order.assignedWriter = req.user._id;
  await order.save();

  res.status(200).json({
    status: "success",
    data: { order },
  });
});

exports.assignWriter = catchAsync(async (req, res, next) => {
  // req.user comes from your auth middleware
  if (req.user.role !== "admin") {
    return next(new AppError("Only admins can assign writers", 403));
  }

  const { orderId, writerId } = req.body;

  // Check that the chosen user is actually a writer
  const writer = await User.findOne({ _id: writerId, role: "writer" });
  if (!writer) {
    return next(new AppError("Invalid writer ID or user is not a writer", 400));
  }

  const updatedOrder = await Order.findByIdAndUpdate(
    orderId,
    { assignedWriter: writerId },
    { new: true, runValidators: true }
  );

  res.status(200).json({
    status: "success",
    data: { order: updatedOrder },
  });
});
