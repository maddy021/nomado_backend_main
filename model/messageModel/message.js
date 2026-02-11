import mongoose from 'mongoose';

const ContentSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["text", "context"],
      required: true,
    },

    text: {
      type: String,
    },

    context: {
      destination: String,
      duration: Number,
      TravelMoods: [String],
      ineterestAreas: [String],
      preferences: [String],
      Routes: [String],

      departureDetails: [
        {
          from: String,
          date: String,
        },
      ],

      UseFulInfo: [String],
      EmergencyContacts: [String],
      Itinerary: [String],
    },
  },
  { _id: false }
);


const MessageSchema = new mongoose.Schema({
  chatId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Chat',
    required: true
  },

  sender: {
    type: String,
    enum: ['user', 'bot'],
    required: true
  },

  content: {
    type: [ContentSchema],
    required: true
  },

  quickReplies: {
    type: [String],
    default: []
  }
}, { timestamps: true });

const Message = mongoose.model('Message', MessageSchema);
export default Message;