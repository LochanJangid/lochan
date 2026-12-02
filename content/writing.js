export const writingArticles = [
  {
    slug: "linear-regression-gradient-descent",
    badge: "ML FROM SCRATCH",
    emoji: "📉",
    tileBg: "bg-[var(--aqua)]",
    title: "Lecture on Linear Regression & Gradient Descent From Scratch | by Lochan Jangid",
    summary:
      "We build linear regression and gradient descent from scratch, starting from a single equation (4x = 12) and ending with a house-price model trained with PyTorch tensors, matrix multiplication. We cover the derivative and chain rule by hand, why the squared error is used, why gradient descent can fail on unscaled features. This model is a single-layer neural network, so it is the starting point for both classical machine learning and deep learning. Basic Python is the only prerequisite.",
    whyMade:
      "Built step by step with basic Python as the only prerequisite—connecting classical linear regression and gradient descent directly to single-layer neural networks in PyTorch.",
    metaDescription:
      "Build linear regression and gradient descent from scratch in Python and PyTorch—from 4x = 12, derivatives, and chain rule to matrix multiplication and autograd.",
    youtubeId: "D8Exwj1_yEQ",
    publishedAt: "2026-12-02",
    publishedLabel: "Dec 2, 2026",
    duration: null,
    durationLabel: "18 Chapters (1h+)",
    durationSeconds: null,
    durationIso: null,
    prerequisites: "Basic Python",
    tags: [
      "LinearRegression",
      "GradientDescent",
      "PyTorch",
      "Python",
      "DeepLearning",
      "FromScratch",
    ],
    stack: ["Python", "PyTorch", "Matrix Math", "Autograd"],
    repoUrl:
      "https://colab.research.google.com/drive/1vn_ZsqwSp16cI8O7gVltU5sJNSJrXNRW?usp=sharing",
    exercises: [
      {
        id: "EX1",
        title: "Reusable OOP LinearRegression Class",
        prompt:
          "Turn what we built into a reusable Python class with OOP. Create a LinearRegression class with a train(X, y) method that runs gradient descent and a predict(X) method that returns predictions for new data. Use the matrix form (X @ w) so it works for any number of features. Standardize the features inside the class and store the training mean and std, so predict() scales new data the same way.",
      },
      {
        id: "EX2",
        title: "Learning Rate Sweep & Divergence Threshold",
        prompt:
          "Try learning rates from 0.001 to 1.0 on the scaled data and plot the loss for each one. Where does it start to explode?",
      },
    ],
    references: [
      {
        label: "Google Colab Notebook",
        url: "https://colab.research.google.com/drive/1vn_ZsqwSp16cI8O7gVltU5sJNSJrXNRW?usp=sharing",
      },
      {
        label: "Written tutorial with all the code (DEV)",
        url: "https://dev.to/lochanjangid/lecture-on-linear-regression-gradient-descent-from-scratch-by-lochan-jangid-fb5",
      },
      {
        label: "Short explanation, no code (Medium)",
        url: "https://medium.com/@lochanjangidcoder/lecture-on-linear-regression-gradient-descent-from-scratch-by-lochan-jangid-f0d5ba9115f8",
      },
      {
        label: "Derivative (Wikipedia)",
        url: "https://en.wikipedia.org/wiki/Derivative",
      },
      {
        label: "Gradient descent (Google Developers ML)",
        url: "https://developers.google.com/machine-learning/crash-course/linear-regression/gradient-descent",
      },
      {
        label: "PyTorch Documentation",
        url: "https://docs.pytorch.org/docs/2.15/index.html",
      },
      {
        label: "PyTorch Backpropagation (Autograd Tutorial)",
        url: "https://docs.pytorch.org/tutorials/beginner/blitz/autograd_tutorial.html",
      },
      {
        label: "Matrix Multiplication (Wikipedia)",
        url: "https://en.wikipedia.org/wiki/Matrix_multiplication",
      },
      {
        label: "Portfolio (lochan.vercel.app)",
        url: "https://lochan.vercel.app",
      },
      {
        label: "GitHub (@LochanJangid)",
        url: "https://github.com/LochanJangid",
      },
      {
        label: "LinkedIn (lochan-jangid)",
        url: "https://linkedin.com/in/lochan-jangid",
      },
    ],
    chapters: [
      {
        time: "00:00",
        seconds: 0,
        title: "Introduction",
      },
      {
        time: "00:16",
        seconds: 16,
        title: "Core idea of gradient descent (solving 4x = 12)",
      },
      {
        time: "03:14",
        seconds: 194,
        title: "Derivatives and slope intuition",
      },
      {
        time: "07:38",
        seconds: 458,
        title: "Use squared error",
      },
      {
        time: "09:11",
        seconds: 551,
        title: "Chain rule and updating x",
      },
      {
        time: "14:07",
        seconds: 847,
        title: "Gradient descent loop and learning rate",
      },
      {
        time: "16:12",
        seconds: 972,
        title: "House price dataset & PyTorch tensors",
      },
      {
        time: "20:00",
        seconds: 1200,
        title: "Linear equation & hypothesis function (hx = wx + b)",
      },
      {
        time: "24:18",
        seconds: 1458,
        title: "Mean squared error (MSE) loss function",
      },
      {
        time: "26:03",
        seconds: 1563,
        title: "Deriving partial derivatives by hand",
      },
      {
        time: "31:11",
        seconds: 1871,
        title: "Training & testing the 1-feature model",
      },
      {
        time: "34:40",
        seconds: 2080,
        title: "Multi-feature linear regression (adding bedrooms)",
      },
      {
        time: "39:13",
        seconds: 2353,
        title: "Why unscaled features fail & z-score standardization",
      },
      {
        time: "45:41",
        seconds: 2741,
        title: "Connection to neural networks",
      },
      {
        time: "46:03",
        seconds: 2763,
        title: "Matrix multiplication (X @ w) in PyTorch",
      },
      {
        time: "53:09",
        seconds: 3189,
        title: "Backpropagation and autograd (loss.backward)",
      },
      {
        time: "58:10",
        seconds: 3490,
        title: "Plotting the loss curve & final predictions",
      },
      {
        time: "1:01:56",
        seconds: 3716,
        title: "Summary & visual recap",
      },
    ],
  },
  {
    slug: "rag-zero-to-hero",
    badge: "RAG MASTERCLASS",
    emoji: "🧠",
    tileBg: "bg-[var(--sun)]",
    title: "RAG: Zero to Hero | From Naive RAG to Advanced RAG",
    summary:
      "Learn Retrieval-Augmented Generation (RAG) from scratch with Python in this comprehensive RAG tutorial. This hands-on guide takes you from Naive RAG to Advanced RAG and Modular RAG, explaining how RAG systems work internally and how to build them step by step.",
    whyMade:
      "Made because no existing tutorial covered RAG from zero to advanced in an in-depth, first-principles teaching approach.",
    metaDescription:
      "Learn Retrieval-Augmented Generation (RAG) from scratch with Python. This hands-on guide takes you from Naive RAG to Advanced RAG and Modular RAG.",
    youtubeId: "aenpTk8blIs",
    publishedAt: "2026-11-04",
    publishedLabel: "Nov 4, 2026",
    duration: "79:21",
    durationLabel: "79:21 (~79 min)",
    durationSeconds: 4761,
    durationIso: "PT1H19M21S",
    tags: ["RAG", "RAGTutorial", "Python", "GenerativeAI", "LLM"],
    stack: ["Python", "Scikit-learn", "FAISS", "Groq"],
    repoUrl:
      "https://colab.research.google.com/drive/1mnmYSLZqQSMRXXdvdJdZJnml7_PHgJrC?usp=sharing",
    references: [
      {
        label: "Original RAG paper (Lewis et al., 2020)",
        url: "https://arxiv.org/abs/2005.11401",
      },
      {
        label: "RAG survey (Gao et al., 2023)",
        url: "https://arxiv.org/abs/2312.10997",
      },
      {
        label: "Scikit-learn TF-IDF",
        url: "https://scikit-learn.org/stable/modules/generated/sklearn.feature_extraction.text.TfidfVectorizer.html",
      },
      {
        label: "Groq Cloud",
        url: "https://console.groq.com/",
      },
      {
        label: "Colab Notebooks",
        url: "https://colab.research.google.com/drive/1mnmYSLZqQSMRXXdvdJdZJnml7_PHgJrC?usp=sharing",
      },
    ],
    chapters: [
      {
        time: "00:00",
        seconds: 0,
        title: "Introduction: Overcoming LLM Hallucinations with RAG",
      },
      {
        time: "02:07",
        seconds: 127,
        title: "RAG System Architecture: Naive vs. Advanced vs. Modular",
      },
      {
        time: "02:45",
        seconds: 165,
        title: "Loading Raw Text Corpora & Preprocessing",
      },
      {
        time: "03:32",
        seconds: 212,
        title: "Text Chunking Strategies: Fixed-Window vs. Context Windows",
      },
      {
        time: "06:21",
        seconds: 381,
        title: "Sparse Retrieval: TF-IDF Vectorizer Implementation",
      },
      {
        time: "11:09",
        seconds: 669,
        title: "Vector Normalization & FAISS Indexing",
      },
      {
        time: "14:17",
        seconds: 857,
        title: "Query Vectorization & Top-K Retrieval",
      },
      {
        time: "18:11",
        seconds: 1091,
        title: "Prompt Engineering & LLM Context Augmentation",
      },
      {
        time: "23:42",
        seconds: 1422,
        title: "Chunk Optimization: Boundary Errors, Overlap & Word Truncation",
      },
      {
        time: "36:35",
        seconds: 2195,
        title: "Building the Naive RAG Pipeline",
      },
      {
        time: "39:58",
        seconds: 2398,
        title: "Advanced RAG: Query Rewriting & Expansion",
      },
      {
        time: "48:36",
        seconds: 2916,
        title: "Advanced RAG: Context Reranking & Noise Filtering",
      },
      {
        time: "55:51",
        seconds: 3351,
        title: "Benchmarking the Advanced RAG Pipeline",
      },
      {
        time: "58:14",
        seconds: 3494,
        title: "Modular RAG: Intent-Based Query Routing",
      },
      {
        time: "01:01:58",
        seconds: 3718,
        title: "Multi-Query Generation & Parallel Retrieval",
      },
      {
        time: "01:10:00",
        seconds: 4200,
        title: "Reciprocal Rank Fusion (RRF): Algorithm & Scoring",
      },
      {
        time: "01:14:05",
        seconds: 4445,
        title: "Integrating & Testing Modular RAG",
      },
      {
        time: "01:15:32",
        seconds: 4532,
        title: "Original RAG Paper vs. 2023 Survey: Design Tradeoffs",
      },
    ],
  },
];
