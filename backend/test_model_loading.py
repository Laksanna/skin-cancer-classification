"""
Test script to verify model architecture and weight loading
Run this before starting the API server to ensure everything works
"""
import os
import sys
from pathlib import Path
import tensorflow as tf
import numpy as np

# Add current directory to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from soft_attention import SoftAttention
from tensorflow.keras.layers import MaxPooling2D, Dropout, Flatten, Dense, Activation, concatenate
from tensorflow.keras.models import Model

def build_model():
    """Build the model architecture exactly as in training"""
    print("Building InceptionResNetV2 base model...")
    # Recreate InceptionResNetV2 base model
    irv2 = tf.keras.applications.InceptionResNetV2(
        include_top=True,
        weights="imagenet",
        input_tensor=None,
        input_shape=None,
        pooling=None,
        classifier_activation="softmax",
    )
    
    print("Extracting layer output...")
    # Exclude last 28 layers
    conv = irv2.layers[-28].output
    print(f"Layer output shape: {conv.shape}")
    
    print("Applying SoftAttention layer...")
    # Apply SoftAttention layer
    attention_layer, att_map = SoftAttention(
        ch=int(conv.shape[-1]),
        m=16,
        concat_with_x=False,
        aggregate=True,
    )(conv)
    
    print("Building final layers...")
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
    
    print(f"Model built successfully!")
    print(f"Input shape: {model.input_shape}")
    print(f"Output shape: {model.output_shape}")
    print(f"Total parameters: {model.count_params():,}")
    
    return model

def test_model_loading():
    """Test loading model weights"""
    model_path = Path("models/skin_cancer.weights.h5")
    
    if not model_path.exists():
        print(f"❌ Model weights not found at {model_path}")
        print("Please place your trained weights file at: models/skin_cancer.weights.h5")
        return False
    
    try:
        print(f"\n{'='*60}")
        print("Testing Model Architecture and Weight Loading")
        print(f"{'='*60}\n")
        
        # Build model
        model = build_model()
        
        # Load weights
        print(f"\nLoading weights from {model_path}...")
        model.load_weights(str(model_path))
        print("✅ Weights loaded successfully!")
        
        # Test prediction with dummy input
        print("\nTesting prediction with dummy input...")
        dummy_input = np.random.rand(1, 299, 299, 3)
        dummy_input = tf.keras.applications.inception_resnet_v2.preprocess_input(dummy_input)
        
        prediction = model.predict(dummy_input, verbose=0)
        predicted_class = np.argmax(prediction[0])
        confidence = prediction[0][predicted_class]
        
        class_names = ['akiec', 'bcc', 'bkl', 'df', 'mel', 'nv', 'vasc']
        print(f"✅ Prediction successful!")
        print(f"   Predicted class: {class_names[predicted_class]} (index: {predicted_class})")
        print(f"   Confidence: {confidence:.4f}")
        print(f"   All predictions: {[f'{name}: {pred[0]:.4f}' for name, pred in zip(class_names, prediction.T)]}")
        
        print(f"\n{'='*60}")
        print("✅ All tests passed! Model is ready to use.")
        print(f"{'='*60}\n")
        return True
        
    except Exception as e:
        print(f"\n❌ Error: {str(e)}")
        import traceback
        print("\nFull traceback:")
        print(traceback.format_exc())
        return False

if __name__ == "__main__":
    success = test_model_loading()
    sys.exit(0 if success else 1)

