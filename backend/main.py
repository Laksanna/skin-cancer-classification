from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import uvicorn
import numpy as np
from PIL import Image
import io
import os
from pathlib import Path
import tensorflow as tf
from tensorflow.keras.layers import MaxPooling2D, Dropout, Flatten, Dense, Activation, concatenate
from tensorflow.keras.models import Model
from typing import Optional
import logging
import base64
from scipy.ndimage import gaussian_filter
import cv2
from soft_attention import SoftAttention

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="Skin Cancer Classification API", version="1.0.0")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],  # Vite default port
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Model and class names - matching your training code
MODEL_PATH = Path("models/skin_cancer.weights.h5")
CLASS_NAMES = [
    "akiec",  # Actinic keratoses
    "bcc",    # Basal cell carcinoma
    "bkl",    # Benign keratosis
    "df",     # Dermatofibroma
    "mel",    # Melanoma
    "nv",     # Melanocytic nevi
    "vasc"    # Vascular lesions
]

# Human-readable class names for display
CLASS_NAMES_DISPLAY = [
    "Actinic keratoses",
    "Basal cell carcinoma",
    "Benign keratosis",
    "Dermatofibroma",
    "Melanoma",
    "Melanocytic nevi",
    "Vascular lesions"
]

# Global variable to store loaded model
model = None
attention_model = None  # Model that outputs attention maps

def build_model():
    """Build the model architecture exactly as in training"""
    # Recreate InceptionResNetV2 base model
    irv2 = tf.keras.applications.InceptionResNetV2(
        include_top=True,
        weights="imagenet",
        input_tensor=None,
        input_shape=None,
        pooling=None,
        classifier_activation="softmax",
    )
    
    # Exclude last 28 layers
    conv = irv2.layers[-28].output
    
    # Apply SoftAttention layer
    attention_layer, att_map = SoftAttention(
        ch=int(conv.shape[-1]),
        m=16,
        concat_with_x=False,
        aggregate=True,
    )(conv)
    
    # Continue building the model
    attention_layer = MaxPooling2D(pool_size=(2, 2), padding="same")(attention_layer)
    conv = MaxPooling2D(pool_size=(2, 2), padding="same")(conv)
    conv = concatenate([conv, attention_layer])
    conv = Activation('relu')(conv)
    conv = Dropout(0.5)(conv)
    output = Flatten()(conv)
    output = Dense(7, activation='softmax')(output)
    
    # Define the full model
    model = Model(inputs=irv2.input, outputs=output)
    
    # Compile model (same as training)
    opt1 = tf.keras.optimizers.Adam(learning_rate=0.01, epsilon=0.1)
    model.compile(
        optimizer=opt1,
        loss='categorical_crossentropy',
        metrics=['accuracy']
    )
    
    return model

def build_attention_model():
    """Build a model that outputs both predictions and attention maps"""
    # Recreate InceptionResNetV2 base model
    irv2 = tf.keras.applications.InceptionResNetV2(
        include_top=True,
        weights="imagenet",
        input_tensor=None,
        input_shape=None,
        pooling=None,
        classifier_activation="softmax",
    )
    
    # Exclude last 28 layers
    conv = irv2.layers[-28].output
    
    # Apply SoftAttention layer
    attention_layer, att_map = SoftAttention(
        ch=int(conv.shape[-1]),
        m=16,
        concat_with_x=False,
        aggregate=True,
    )(conv)
    
    # Continue building the model
    attention_layer_pooled = MaxPooling2D(pool_size=(2, 2), padding="same")(attention_layer)
    conv_pooled = MaxPooling2D(pool_size=(2, 2), padding="same")(conv)
    conv_merged = concatenate([conv_pooled, attention_layer_pooled])
    conv_merged = Activation('relu')(conv_merged)
    conv_merged = Dropout(0.5)(conv_merged)
    output = Flatten()(conv_merged)
    output = Dense(7, activation='softmax')(output)
    
    # Define model with both prediction and attention map outputs
    attention_model = Model(inputs=irv2.input, outputs=[output, att_map])
    
    return attention_model

def load_model():
    """Load the trained model weights"""
    global model, attention_model
    if model is None:
        if not MODEL_PATH.exists():
            logger.warning(f"Model weights not found at {MODEL_PATH}. Please ensure model weights are saved.")
            return None
        try:
            # Build the model architecture
            logger.info("Building model architecture...")
            model = build_model()
            
            # Build attention model
            logger.info("Building attention model...")
            attention_model = build_attention_model()
            
            # Load the weights
            logger.info(f"Loading weights from {MODEL_PATH}...")
            model.load_weights(str(MODEL_PATH))
            # Load same weights into attention model
            attention_model.load_weights(str(MODEL_PATH))
            logger.info("Model weights loaded successfully!")
        except Exception as e:
            logger.error(f"Error loading model: {str(e)}")
            import traceback
            logger.error(traceback.format_exc())
            return None
    return model

def generate_gradcam(attention_map, original_image):
    """Generate Grad-CAM visualization from attention map"""
    # Convert attention map to numpy
    if hasattr(attention_map, 'numpy'):
        att_map = attention_map.numpy()[0]
    else:
        att_map = attention_map[0]
    
    # Remove channel dimension if present
    if len(att_map.shape) == 3:
        att_map = np.squeeze(att_map)
    
    # Sum across channels if multiple channels
    if len(att_map.shape) == 3:
        att_map = np.sum(att_map, axis=-1)
    
    # Normalize attention map
    att_map = np.maximum(att_map, 0)
    att_map = (att_map - np.min(att_map)) / (np.max(att_map) - np.min(att_map) + 1e-8)
    
    # Apply Gaussian smoothing
    att_map = gaussian_filter(att_map, sigma=1.0)
    
    # Resize to match original image size (299x299)
    att_map_resized = cv2.resize(att_map, (299, 299), interpolation=cv2.INTER_CUBIC)
    
    # Apply gamma correction for better contrast
    att_map_scaled = np.power(att_map_resized, 0.8)
    att_map_uint8 = np.uint8(255 * att_map_scaled)
    
    # Apply JET colormap
    heatmap = cv2.applyColorMap(att_map_uint8, cv2.COLORMAP_JET)
    heatmap = cv2.cvtColor(heatmap, cv2.COLOR_BGR2RGB)
    heatmap = heatmap.astype(np.float32) / 255.0
    
    # Prepare original image
    if isinstance(original_image, Image.Image):
        orig_array = np.array(original_image.resize((299, 299)))
    else:
        orig_array = original_image
    
    if orig_array.max() > 1.0:
        orig_array = orig_array.astype(np.float32) / 255.0
    
    # Overlay heatmap on original image
    overlay = cv2.addWeighted(orig_array, 0.65, heatmap, 0.35, 0)
    
    # Convert to PIL Image
    overlay_image = Image.fromarray((overlay * 255).astype(np.uint8))
    
    # Convert to base64
    buffered = io.BytesIO()
    overlay_image.save(buffered, format="PNG")
    img_str = base64.b64encode(buffered.getvalue()).decode()
    
    return img_str

def preprocess_image(image: Image.Image) -> np.ndarray:
    """Preprocess image for InceptionResNetV2 model prediction"""
    # Resize to 299x299 (InceptionResNetV2 input size)
    image = image.resize((299, 299))
    # Convert to RGB if needed
    if image.mode != 'RGB':
        image = image.convert('RGB')
    # Convert to array
    img_array = np.array(image)
    # Add batch dimension
    img_array = np.expand_dims(img_array, axis=0)
    # Use InceptionResNetV2 preprocessing (normalizes to [-1, 1])
    img_array = tf.keras.applications.inception_resnet_v2.preprocess_input(img_array)
    return img_array

@app.on_event("startup")
async def startup_event():
    """Load model on startup"""
    load_model()

@app.get("/")
async def root():
    return {"message": "Skin Cancer Classification API", "status": "running"}

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    model_status = "loaded" if model is not None else "not_loaded"
    return {
        "status": "healthy",
        "model_status": model_status
    }

@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    """
    Predict skin cancer type from uploaded image with Grad-CAM visualization
    """
    # Validate file type
    if not file.content_type.startswith('image/'):
        raise HTTPException(status_code=400, detail="File must be an image")
    
    try:
        # Read image file
        contents = await file.read()
        image = Image.open(io.BytesIO(contents))
        original_image = image.copy()
        
        # Preprocess image
        processed_image = preprocess_image(image)
        
        # Load model if not already loaded
        current_model = load_model()
        global attention_model
        if current_model is None or attention_model is None:
            raise HTTPException(
                status_code=503,
                detail="Model not available. Please ensure model weights are saved in models/skin_cancer.weights.h5"
            )
        
        # Make prediction with attention model
        predictions, attention_maps = attention_model.predict(processed_image, verbose=0)
        predicted_class_idx = np.argmax(predictions[0])
        confidence = float(predictions[0][predicted_class_idx])
        
        # Get class name (both code and display name)
        predicted_class_code = CLASS_NAMES[predicted_class_idx]
        predicted_class_display = CLASS_NAMES_DISPLAY[predicted_class_idx]
        
        # Get all predictions with confidence scores
        all_predictions = [
            {
                "class": CLASS_NAMES[i],
                "class_display": CLASS_NAMES_DISPLAY[i],
                "confidence": float(predictions[0][i])
            }
            for i in range(len(CLASS_NAMES))
        ]
        # Sort by confidence
        all_predictions.sort(key=lambda x: x["confidence"], reverse=True)
        
        # Generate Grad-CAM visualization
        try:
            gradcam_image = generate_gradcam(attention_maps, original_image)
        except Exception as e:
            logger.warning(f"Error generating Grad-CAM: {str(e)}")
            gradcam_image = None
        
        return JSONResponse({
            "predicted_class": predicted_class_code,
            "predicted_class_display": predicted_class_display,
            "confidence": confidence,
            "all_predictions": all_predictions,
            "class_index": int(predicted_class_idx),
            "gradcam_image": gradcam_image
        })
        
    except Exception as e:
        logger.error(f"Prediction error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error processing image: {str(e)}")

@app.get("/classes")
async def get_classes():
    """Get list of all possible classes"""
    classes = [
        {
            "code": CLASS_NAMES[i],
            "display": CLASS_NAMES_DISPLAY[i]
        }
        for i in range(len(CLASS_NAMES))
    ]
    return {"classes": classes}

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)

