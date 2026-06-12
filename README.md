# DermaInsight - Explainable AI-Driven Framework for Skin Cancer Classification

An AI-powered web application for automated skin cancer classification using deep learning and Explainable AI (XAI). The system classifies dermoscopic images into seven skin lesion categories and provides Grad-CAM visualizations to explain the model's predictions, improving transparency and trust in AI-assisted diagnosis.

---

## 📌 Overview

Skin cancer is one of the most common forms of cancer worldwide, where early detection plays a crucial role in improving treatment outcomes. This project combines deep learning and Explainable Artificial Intelligence (XAI) to build an intelligent diagnostic support system capable of classifying skin lesions from dermoscopic images.

The framework uses the **InceptionResNetV2** architecture trained on the **HAM10000 dataset** and integrates **Grad-CAM** to visualize the image regions that influenced the model's decision.

---

## 🎯 Objectives

* Classify dermoscopic images into seven skin lesion categories.
* Improve diagnostic accuracy using deep learning.
* Provide visual explanations using Grad-CAM.
* Develop a user-friendly web interface for image upload and result visualization.
* Generate downloadable medical reports.
* Maintain prediction history using database storage.

---

## 🔬 Supported Skin Lesion Classes

| Class | Description                                     |
| ----- | ----------------------------------------------- |
| akiec | Actinic Keratoses and Intraepithelial Carcinoma |
| bcc   | Basal Cell Carcinoma                            |
| bkl   | Benign Keratosis-like Lesions                   |
| df    | Dermatofibroma                                  |
| mel   | Melanoma                                        |
| nv    | Melanocytic Nevi                                |
| vasc  | Vascular Lesions                                |

---

## 🏗️ System Architecture

```text
User Upload
      │
      ▼
Preprocessing
(Resize, Normalize, Augmentation)
      │
      ▼
InceptionResNetV2
Feature Extraction & Classification
      │
      ▼
Prediction Results
      │
      ├── Confidence Scores
      ├── Grad-CAM Heatmap
      └── PDF Report Generation
      │
      ▼
SQLite Database Storage
```

---

## ✨ Key Features

### 🧠 Deep Learning Classification

* InceptionResNetV2-based architecture
* Multi-class skin lesion classification
* Transfer learning and fine-tuning

### 🔍 Explainable AI (XAI)

* Grad-CAM visualization
* Highlights lesion regions influencing predictions
* Improves model transparency and clinical trust

### 🌐 Web Application

* Responsive React.js frontend
* FastAPI backend
* Real-time prediction workflow

### 📄 PDF Report Generation

* Prediction results
* Confidence scores
* Grad-CAM visualization
* Patient information

### 💾 Data Management

* SQLite database integration
* Prediction history storage
* Report management

---

## 📊 Dataset

### HAM10000 Dataset

(Human Against Machine with 10,000 Training Images)

* 10,015 dermoscopic images
* 7 skin lesion categories
* Publicly available benchmark dataset

### Data Augmentation

* Rotation
* Horizontal & Vertical Flipping
* Zooming
* Brightness Adjustment
* Random Shifting and Cropping

---

## ⚙️ Model Configuration

| Parameter      | Value                     |
| -------------- | ------------------------- |
| Model          | InceptionResNetV2         |
| Dataset        | HAM10000                  |
| Optimizer      | Adam                      |
| Loss Function  | Categorical Cross Entropy |
| Epochs         | 25                        |
| Batch Size     | 32                        |
| Explainability | Grad-CAM                  |

---

## 📈 Performance

### Results

* Overall Accuracy: **85%**
* Multi-class Skin Lesion Classification
* Strong ROC-AUC performance across all classes
* Explainable predictions through Grad-CAM heatmaps

---

## 🛠️ Technology Stack

### Frontend

* React.js
* HTML
* CSS
* JavaScript

### Backend

* FastAPI
* Uvicorn
* Python

### AI & Machine Learning

* TensorFlow
* InceptionResNetV2
* Grad-CAM

### Database

* SQLite

### Reporting

* ReportLab

---

## 🚀 Installation

### Clone Repository

```bash
git clone https://github.com/<your-username>/skin-cancer-classification.git
cd skin-cancer-classification
```

### Backend Setup

```bash
cd backend

python -m venv venv

# Windows
venv\Scripts\activate

pip install -r requirements.txt

uvicorn main:app --reload
```

### Frontend Setup

```bash
cd frontend

npm install
npm start
```

---

## 📂 Project Structure

```text
skin-cancer-classification/
│
├── backend/
│   ├── main.py
│   ├── models/
│   ├── services/
│   ├── database/
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   ├── components/
│   ├── pages/
│   └── public/
│
├── dataset/
├── reports/
├── README.md
```

---

## 🔮 Future Enhancements

* Integration of Vision Transformers (ViT)
* Support for additional skin lesion categories
* Cloud deployment
* Multi-user authentication
* Mobile application support
* Integration with Electronic Health Records (EHR)

---

## ⚠️ Disclaimer

This system is intended for educational and research purposes only and should not replace professional medical diagnosis. Clinical decisions should always be made by qualified healthcare professionals.

