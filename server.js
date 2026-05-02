require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const shortid = require("shortid");

const app = express();
app.use(express.json());

// DB connect
if (!process.env.MONGO_URI) {
  console.error("MONGO_URI is not set!");
  process.exit(1);
}

mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB Connected"))
  .catch(err => console.log(err));

// Schema
const Url = mongoose.model("Url", {
  shortId: { type: String, unique: true },
  longUrl: String,
  accessCount: { type: Number, default: 0 }
});

// POST /shortUrl
app.post("/shortUrl", async (req, res) => {
  const { longUrl } = req.body;
  if (!longUrl) return res.status(400).json({ error: "URL required" });

  let shortId;
  let exists;
  do {
    shortId = shortid.generate();
    exists = await Url.findOne({ shortId });
  } while (exists);

  const url = await Url.create({ shortId, longUrl });
  res.json({
    shortUrl: `${process.env.BASE_URL}/${shortId}`,
    url
  });
});

// GET /:shortId
app.get("/:shortId", async (req, res) => {
  const url = await Url.findOneAndUpdate(
    { shortId: req.params.shortId },
    { $inc: { accessCount: 1 } },
    { new: true }
  );

  if (!url) return res.status(404).send("Not found");

  res.redirect(url.longUrl);
});

// PATCH /:shortId
app.patch("/:shortId", async (req, res) => {
  const { longUrl, accessCount } = req.body;

  const updated = await Url.findOneAndUpdate(
    { shortId: req.params.shortId },
    {
      ...(longUrl && { longUrl }),
      ...(accessCount !== undefined && { accessCount })
    },
    { new: true }
  );

  if (!updated) return res.status(404).send("Not found");

  res.json(updated);
});

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on ${PORT}`));