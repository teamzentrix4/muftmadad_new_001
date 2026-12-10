const {
  createReviewService,
  getAllReviewService,
  getCityReviewsService,
  updateReviewService,
  deleteReviewService
} = require("../services/review.services");
const recycleBinService = require('../services/recycleBin.service');
const pool = require('../config/db');
const { validatePersonName } = require('../utils/validation');

const createReviewController = async (req, res) => {
  try {
    const { name, description, treatment, rating, city, date } = req.body;

    const cleanName = validatePersonName(name, { required: true, label: "Name", field: "name" });
    if (!description || !String(description).trim()) {
      return res.status(400).json({ message: "Review description is required.", field: "description" });
    }
    const numRating = Number(rating);
    if (!Number.isInteger(numRating) || numRating < 1 || numRating > 5) {
      return res.status(400).json({ message: "Rating must be between 1 and 5.", field: "rating" });
    }

    const review = await createReviewService({
      name: cleanName,
      description: String(description).trim(),
      treatment,
      rating: numRating,
      city,
      date,
    });

    return res.status(201).json({
      message: "Review created successfully",
      data: review,
    });
  } catch (error) {
    console.error("Create review error:", error);
    return res.status(error.statusCode || error.status || 500).json({
      message: error.message || "Failed to create review",
      ...(error.field ? { field: error.field } : {}),
    });
  }
};

const getAllReviewController = async (req, res) => {
  try {
    const reviews = await getAllReviewService();

    return res.status(200).json({
      count: reviews.length,
      data: reviews,
    });
  } catch (error) {
    console.error("Get reviews error:", error);
    return res.status(500).json({
      message: "Failed to fetch reviews",
    });
  }
};

const getCityReviewsController = async (req, res) => {
    try {
        const { city } = req.params;
        const cityreviews = await getCityReviewsService(city);

        return res.status(200).json({
            count: cityreviews.length,
            data: cityreviews
        });
    } catch (error) {
        console.log("Get City reviews Error", error);
        return res.status(500).json({
            message: "Failed to fetch reviews"
        });
    }
};

const updateReviewController = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, description, treatment, rating, city, date } = req.body;

        const cleanName = validatePersonName(name, { required: true, label: "Name", field: "name" });
        if (!description || !String(description).trim()) {
            return res.status(400).json({ message: "Review description is required.", field: "description" });
        }
        const numRating = Number(rating);
        if (!Number.isInteger(numRating) || numRating < 1 || numRating > 5) {
            return res.status(400).json({ message: "Rating must be between 1 and 5.", field: "rating" });
        }

        const updated = await updateReviewService(id, { name: cleanName, description: String(description).trim(), treatment, rating: numRating, city, date });

        if (!updated) {
            return res.status(404).json({ message: "Review not found" });
        }

        return res.status(200).json({ message: "Review updated successfully", data: updated });
    } catch (error) {
        console.error("Update review error:", error);
        return res.status(error.statusCode || error.status || 500).json({
            message: error.message || "Failed to update review",
            ...(error.field ? { field: error.field } : {}),
        });
    }
};

const deleteReviewController = async (req, res) => {
    try {
        const { id } = req.params;
        const check = await pool.query('SELECT * FROM reviews WHERE id = $1', [id]);
        if (!check.rows[0]) {
            return res.status(404).json({ message: "Review not found" });
        }

        const existingReview = check.rows[0];

        // Archive into recycle bin with Deleter audit info
        await recycleBinService.moveToBin({
            entityType: 'review',
            entityId: existingReview.id,
            entityName: `${existingReview.name || 'User'} (${existingReview.treatment || 'Review'})`,
            sourceDashboard: 'Review Dashboard',
            originalData: existingReview,
            deletedByUser: req.adminUser || req.user
        });

        const deleted = await deleteReviewService(id);
        return res.status(200).json({ message: "Review moved to recycle bin successfully", data: deleted });
    } catch (error) {
        console.error("Delete review error:", error);
        return res.status(500).json({ message: "Failed to delete review" });
    }
};

module.exports = {
  createReviewController,
  getAllReviewController,
  getCityReviewsController,
  updateReviewController,
  deleteReviewController  
};
