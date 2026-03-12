# DeepScan AI - Deepfake & Media Integrity Detector

DeepScan is a high-performance, AI-powered media analysis tool designed to detect deepfakes and verify the integrity of images, videos, and audio. It uses a Vision Transformer (ViT) ensemble architecture to identify spatial anomalies, physiological inconsistencies, and digital manipulation.

![DeepScan Preview](frontend/assets/flow-sketch.png)

## 🚀 Features

- **Multi-Modal Detection**: Supports Image (JPG/PNG), Video (MP4), and Audio (WAV) analysis.
- **Ensemble Reasoning**: Uses a multi-crop geometric slicing strategy to analyze different parts of an image/frame for localized manipulation.
- **Micro-expression Analysis**: Specifically tuned to detect physiological inconsistencies in facial movements (blinking, lighting geometry).
- **Audio Spectrogram Analysis**: Converts audio files into Mel-Spectrograms and uses Vision Transformers to detect synthetic voice signatures and "visual tearing" in audio data.
- **Premium UI**: Modern, responsive dashboard with dynamic progress tracking and detailed integrity reports.
- **PDF Export**: Generate professional analysis reports for presentation and pitch.

## 🛠️ Technology Stack

- **Backend**: FastAPI (Python), Uvicorn
- **AI/ML**: HuggingFace Transformers, PyTorch, OpenCV, Librosa
- **Frontend**: Vanilla HTML5, CSS3 (Modern Glassmorphism), JavaScript (WebSockets)
- **Deployment**: Docker, Docker Compose, Nginx

## 🏁 Getting Started

### Method 1: Local Setup (Recommended for Development)

1.  **Start the Backend Server**:
    Open a terminal in the root folder and run:
    ```bash
    cd backend
    bash start.sh
    ```
    *This script creates the virtual environment, installs dependencies, and starts the **Uvicorn** server at `http://127.0.0.1:8000`.*

2.  **Open the Frontend**:
    Open the `frontend/index.html` file directly in your browser.
    *Note: If the backend is running, the site will automatically connect via WebSockets to `127.0.0.1:8000` for analysis.*

### Method 2: Docker Setup (Recommended for Portability)

If you have Docker installed, run the entire stack with a single command:
```bash
docker-compose up --build
```
- **Access the Dashboard**: [http://localhost:8080](http://localhost:8080)
- **Access the API (Backend)**: [http://localhost:8000](http://localhost:8000)

## 📁 Project Structure

```text
.
├── backend/
│   ├── main.py           # Core FastAPI application & AI Logic
│   ├── start.sh          # Setup & Startup script
│   ├── requirements.txt  # Python Dependencies
│   └── Dockerfile        # Backend Containerization
├── frontend/
│   ├── index.html        # Main Dashboard UI
│   ├── style.css         # UI Styling & Animations
│   ├── app.js            # Frontend Logic & WebSocket Client
│   └── assets/           # UI Elements & Diagrams
└── docker-compose.yml    # Full stack orchestration
```

## 📄 License

This project is open-source and available for educational pitch purposes.
