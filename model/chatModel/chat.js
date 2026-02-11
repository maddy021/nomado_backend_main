import { Route } from "express";
import mongoose from "mongoose";

const ChatSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    title: {
      type: String,
      default: "New Trip",
    },

    context: {
      destination: String,
      travelDate: String,
      duration: Number,
      budget: String,
      TravelMoods: [String],
      ineterestAreas: [String],
      NumberOfTravelers: Number,
      preferences: [String],
       Itinerary: mongoose.Schema.Types.Mixed,
      //[
      //   {
      //     day: Number,
      //     activities: [String],
      //   },
      // ],
      Routes: [String],
      departureDetails: [
        {
          from: String,
          date: String,
        },
      ],
      Images : [String],
      UseFulInfo: [String],
      EmergencyContacts: [String],
    },

    status: {
      type: String,
      enum: ["collecting", "ready", "completed"],
      default: "collecting",
    },
  },
  { timestamps: true }
);

const Chat = mongoose.model("Chat", ChatSchema);
export default Chat;
