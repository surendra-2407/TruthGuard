const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const { OAuth2Client } = require("google-auth-library");

const AnalysisResult = require("../models/AnalysisResult");
const Article = require("../models/Article");
const User = require("../models/User");
const EmailVerificationCode = require("../models/EmailVerificationCode");
const { isSupabaseEnabled, getSupabaseClient, probeSupabaseSchema } = require("../services/supabaseService");
const asyncHandler = require("../utils/asyncHandler");
const { signToken } = require("../utils/jwt");

const getAdminOverview = asyncHandler(async (_req, res) => {
  const [users, admins, articles, analyses, recentAnalyses] = await Promise.all([
    User.countDocuments({ role: { $ne: "admin" } }),
    User.countDocuments({ role: "admin" }),
    Article.countDocuments(),
    AnalysisResult.countDocuments(),
    AnalysisResult.find()
      .populate("article")
      .sort({ analysisDate: -1 })
      .limit(5)
      .lean()
  ]);

  res.json({
    stats: {
      users,
      admins,
      articles,
      analyses
    },
    recentAnalyses: recentAnalyses.map((item) => ({
      id: item._id,
      verdict: item.verdict,
      credibilityScore: item.credibilityScore,
      analysisDate: item.analysisDate,
      title: item.article?.title || "Untitled submission"
    }))
  });
});

const getAllUsers = asyncHandler(async (_req, res) => {
  let users = [];
  
  // Try Supabase first (main database)
  if (isSupabaseEnabled()) {
    try {
      const supabase = getSupabaseClient();
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (!error && data) {
        users = data.map(user => ({
          id: user.mongo_user_id,
          name: user.name,
          email: user.email,
          createdAt: user.created_at,
          updatedAt: user.updated_at,
          source: 'supabase'
        }));
      }
    } catch (supabaseError) {
      console.warn('Supabase query failed, falling back to MongoDB:', supabaseError.message);
    }
  }
  
  // Fallback to MongoDB or if no users found in Supabase
  if (users.length === 0) {
    const mongoUsers = await User.find({ role: { $ne: "admin" } })
      .select('_id name email createdAt provider avatarUrl googleId')
      .sort({ createdAt: -1 })
      .lean();
    
    users = mongoUsers.map(user => ({
      id: user._id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt,
      provider: user.provider,
      avatarUrl: user.avatarUrl,
      googleId: user.googleId,
      source: 'mongodb'
    }));
  }

  res.json({
    users,
    total: users.length,
    source: isSupabaseEnabled() ? 'supabase' : 'mongodb'
  });
});

const getUserDetails = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  let userDetails = null;
  let userAnalyses = [];
  
  // Try Supabase first
  if (isSupabaseEnabled()) {
    try {
      const supabase = getSupabaseClient();
      
      // Get user profile
      const { data: userData, error: userError } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('mongo_user_id', userId)
        .single();
      
      if (!userError && userData) {
        userDetails = {
          id: userData.mongo_user_id,
          name: userData.name,
          email: userData.email,
          createdAt: userData.created_at,
          updatedAt: userData.updated_at,
          source: 'supabase'
        };
        
        // Get user's analysis results
        const { data: analysesData, error: analysesError } = await supabase
          .from('analysis_results')
          .select('*')
          .eq('mongo_user_id', userId)
          .order('analysis_date', { ascending: false });
        
        if (!analysesError && analysesData) {
          userAnalyses = analysesData.map(analysis => ({
            id: analysis.mongo_analysis_id,
            verdict: analysis.verdict,
            credibilityScore: analysis.credibility_score,
            explanation: analysis.explanation,
            inputType: analysis.input_type,
            analysisDate: analysis.analysis_date,
            source: 'supabase'
          }));
        }
      }
    } catch (supabaseError) {
      console.warn('Supabase query failed, falling back to MongoDB:', supabaseError.message);
    }
  }
  
  // Fallback to MongoDB
  if (!userDetails) {
    const mongoUser = await User.findById(userId).lean();
    if (!mongoUser) {
      res.status(404);
      throw new Error('User not found');
    }
    
    userDetails = {
      id: mongoUser._id,
      name: mongoUser.name,
      email: mongoUser.email,
      createdAt: mongoUser.createdAt,
      provider: mongoUser.provider,
      avatarUrl: mongoUser.avatarUrl,
      googleId: mongoUser.googleId,
      source: 'mongodb'
    };
    
    // Get user's analyses from MongoDB
    const mongoAnalyses = await AnalysisResult.find({ user: userId })
      .populate('article')
      .sort({ analysisDate: -1 })
      .lean();
    
    userAnalyses = mongoAnalyses.map(analysis => ({
      id: analysis._id,
      verdict: analysis.verdict,
      credibilityScore: analysis.credibilityScore,
      explanation: analysis.explanation,
      inputType: analysis.inputType,
      analysisDate: analysis.analysisDate,
      article: analysis.article,
      source: 'mongodb'
    }));
  }

  res.json({
    user: userDetails,
    analyses: userAnalyses,
    totalAnalyses: userAnalyses.length
  });
});

const getDatabaseStats = asyncHandler(async (_req, res) => {
  const stats = {
    mongodb: {
      enabled: false,
      status: 'unknown',
      users: 0,
      analyses: 0,
      articles: 0
    },
    supabase: {
      enabled: false,
      status: 'unknown',
      users: 0,
      analyses: 0,
      tables: []
    }
  };

  // Check Supabase
  if (isSupabaseEnabled()) {
    try {
      const schemaStatus = await probeSupabaseSchema();
      
      const supabase = getSupabaseClient();
      const { count: userCount } = await supabase.from('user_profiles').select('*', { count: 'exact', head: true });
      const { count: analysisCount } = await supabase.from('analysis_results').select('*', { count: 'exact', head: true });
      
      stats.supabase = {
        enabled: true,
        status: schemaStatus.ready ? 'ready' : 'not_ready',
        message: schemaStatus.message,
        users: userCount || 0,
        analyses: analysisCount || 0,
        tables: schemaStatus.availableTables || []
      };
    } catch (error) {
      stats.supabase = {
        enabled: true,
        status: 'error',
        message: error.message
      };
    }
  }
  
  // Check MongoDB
  if (mongoose.connection.readyState === 1) {
    try {
      const [userCount, analysisCount, articleCount] = await Promise.all([
        User.countDocuments(),
        AnalysisResult.countDocuments(),
        Article.countDocuments()
      ]);
      
      stats.mongodb = {
        enabled: true,
        status: 'connected',
        users: userCount,
        analyses: analysisCount,
        articles: articleCount
      };
    } catch (error) {
      stats.mongodb = {
        enabled: true,
        status: 'error',
        message: error.message
      };
    }
  }

  res.json(stats);
});

module.exports = {
  getAdminOverview,
  getAllUsers,
  getUserDetails,
  getDatabaseStats
};
