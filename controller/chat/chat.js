import Chat from "../../model/chatModel/chat.js";
import Message from "../../model/messageModel/message.js";
import { generateItinerary } from "../../services/ai.services.js";
import { extractPlaces } from "../../utils/extractPlaces/places.js";
import { fetchAndUploadImage } from "../../services/cloudinary.js";
import AppError from "../../utils/Error/AppError.js";

export const createChat = async (req, res) => {
  try {
    const userId = req.user._id;
    const { title } = req.body;

    const newChat = new Chat({
      userId,
      title: title || "New Trip",
    });

    await newChat.save();

    res.status(201).json({
      success: true,
      chat: newChat,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const getPlaceImage = async (placeName) => {
  const url = `https://api.unsplash.com/search/photos`;

  const response = await axios.get(url, {
    headers: {
      Authorization: `Client-ID ${process.env.UNSPLASH_ACCESS_KEY}`
    },
    params: {
      query: placeName,
      per_page: 1,
      orientation: "landscape"
    }
  });

  return response.data.results[0]?.urls?.regular || null;
};

export const sendMessage = async (req, res) => {
  try {
    const { chatId, content } = req.body;

    const message = await Message.create({
      chatId,
      sender: "user",
      content,
    });

    const contextBlocks = content.filter(c => c.type === "context");
    let placesToVisitResponseData;
    let placeImage;
    let hasPlaces
    if (contextBlocks.length > 0) {
      const chat = await Chat.findById(chatId);

      if (!chat) {
        throw new AppError("Chat not found", 404);
      }
      console.log("saving to chat..");
      contextBlocks.forEach(block => {
        chat.context = {
          ...chat.context,
          ...block.context,
        };
      });
      const destination=chat?.context?.destination;
      if(destination){
          const placesToVisitResponse= await axios.post(
          "https://places.googleapis.com/v1/places:searchText",
          {
            textQuery: `tourist attractions in ${destination}`
          },
          {
            headers: {
              "Content-Type": "application/json",
              "X-Goog-Api-Key": process.env.GOOGLE_MAPS_API_KEY,
              "X-Goog-FieldMask":
                "places.displayName"
            }
          }
        );
         placesToVisitResponseData=placesToVisitResponse?.data?.places?.map((item)=>item.text);
          hasPlaces =Array.isArray(placesToVisitResponseData) && placesToVisitResponseData.length > 0;
          placeImage=getPlaceImage(destination);
      }
      await chat.save();
      console.log("saved to chat");
    }

    await Chat.findByIdAndUpdate(chatId, {
      updatedAt: new Date(),
    });

    res.status(200).json({
      success: true,
      message,
      places:(destination && hasPlaces)?placesToVisitResponseData:[],
      placeImage:(destination?placeImage:null)
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};


// Get chat messages
export const getChatMessages = async (req, res) => {
  try {
    const { chatId } = req.params;
    if (!chatId) {
      throw new AppError("ChatId is required", 400);
    }
    const messages = await Message.find({ chatId }).sort({ createdAt: 1 });
    console.log("messages", messages);
    if (!messages) {
      throw new AppError("No chat is available", 400);
    }

    res.status(200).json({
      success: true,
      messages,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const getUserChats = async (req, res) => {
  try {
    // const { userId } = req.params;
    const userId = req.user._id;

    const chats = await Chat.find({ userId }).sort({ updatedAt: -1 });

    res.status(200).json({
      success: true,
      chats,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Update chat context
export const updateChatContext = async (req, res) => {
  try {
    const { chatId } = req.params;
    if (!chatId) {
      throw new AppError("chatId is required", chatId);
    }
    const updates = req.body;

    const chat = await Chat.findById(chatId);
    if (!chat) {
      throw new AppError("Chat not found", 404);
    }

    chat.context = {
      ...chat.context,
      ...updates,
    };

    await chat.save();

    res.status(200).json({
      success: true,
      chat,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const generateChatItinerary = async (req, res) => {
  try {
    const { chatId } = req.params;
    const chat = await Message.findOne({ chatId });

    if (!chat) {
      return res.status(404).json({ success: false, message: "Chat not found" });
    }

    const userContext = chat.content.find(c => c.type === "context");
    const userDestination = userContext?.context?.destination;

    if (!userDestination) {
      return res.status(400).json({
        success: false,
        message: "Destination not found inside chat context"
      });
    }
    const itinerary = await generateItinerary(chat);

    const places = extractPlaces(itinerary).filter(p => p && p.length > 3);

    const imageResults = await Promise.all(
      places
      .slice(0, 4)
      .map(place =>
        fetchAndUploadImage(place, userDestination).then(url => ({
          place,
          url
        }))
      )
    );

    const images = {};
    imageResults.forEach(({ place, url }) => {
      images[place] = url;
    });
    
    const chatToUpdate = await Chat.findById(chatId);
    console.log("Updating chat with itinerary and images");
    chatToUpdate.context = {
      ...chatToUpdate.context,
      Images: Object.values(images).filter(Boolean),
      Itinerary: itinerary,
    };

    chatToUpdate.status = "completed";
    await chatToUpdate.save();

    res.status(200).json({
      success: true,
      itinerary,
      images
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
