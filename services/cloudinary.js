import axios from "axios";
import cloudinary from "cloudinary";
import dotenv from "dotenv";
dotenv.config();

cloudinary.v2.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

const UNSPLASH_KEY = process.env.UNSPLASH_ACCESS_KEY;

export async function fetchAndUploadImage(place, destination) {
  const search = `${place} ${destination}`;

  const res = await axios.get(
    "https://api.unsplash.com/search/photos",
    {
      params: { query: search, per_page: 1 },
      headers: {
        Authorization: `Client-ID ${UNSPLASH_KEY}`
      }
    }
  );

  const imageUrl = res.data.results[0]?.urls?.regular;
  if (!imageUrl) return null;

  const upload = await cloudinary.v2.uploader.upload(imageUrl, {
    folder: "nomado/trips"
  });

  return upload.secure_url;
}
