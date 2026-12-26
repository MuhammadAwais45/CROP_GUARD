# CropGuard

CropGuard is a plant-disease project with two user interfaces:

- **Streamlit web app** (`app.py`): runs the trained Keras models locally and
  recognizes 15 plant types followed by crop-specific disease classification.
- **React Native mobile app** (`MOBILE_APP/`): an Android client with a camera
  and photo picker. Its current screen sends images to a configured hosted
  Hugging Face API; it is not currently an offline inference app.

The included model scores are estimates, not definitive agricultural
diagnoses. Review the mobile-app status notes below before using that client.

## Mobile app screenshot

![PlantDoc AI mobile app screenshot](app_screen.jpeg)

The screenshot shows the client interface. Although the screen text says
"offline", the current `MOBILE_APP/App.js` analysis path calls
`MOBILE_APP/src/services/apiService.js`, which uploads the selected image to a
hosted API. Internet access is required for mobile predictions, and the image
is sent off-device.

## Web app flow

![Plant and crop disease detection flowchart](flowchart.png)

The Streamlit application processes an image as follows:

1. The user uploads a JPG, JPEG, or PNG leaf image.
2. Pillow converts it to RGB; TensorFlow resizes it to 160 x 160 pixels.
3. The plant-name classifier selects one of the 15 supported crops.
4. The app selects that crop's specialist disease model.
5. The app displays the crop, predicted condition, and both models' confidence
   scores along with the uploaded image.

The Keras models include their own input rescaling. The app uses models and
label JSON files under `models/`; it does not train models at startup or need
the original training datasets for inference. Models are discovered from their
folders and cached by Streamlit while the app is running.

### Web model classes

The exact output labels are stored alongside each model in
`models/<crop>/class_names.json`.

| Crop | Conditions |
| --- | --- |
| Apple | Apple scab, black rot, cedar apple rust, healthy |
| Banana | Cordana, healthy, Sigatoka |
| Cherry (including sour) | Powdery mildew, healthy |
| Corn (maize) | Cercospora/gray leaf spot, common rust, northern leaf blight, healthy |
| Cucumber | Downy mildew, healthy leaves, powdery mildew |
| Eggplant | Healthy leaf, insect pest disease, white mold disease |
| Grape | Black rot, Esca (black measles), leaf blight, healthy |
| Lemon | Deficiency leaf, dry leaf, healthy leaf |
| Orange | Citrus canker, nutrient deficiency/yellow leaf, healthy leaf |
| Peach | Bacterial spot, healthy |
| Bell pepper | Bacterial spot, healthy |
| Potato | Early blight, late blight, healthy |
| Strawberry | Leaf scorch, healthy |
| Sugarcane | Bacterial blights, healthy, yellow |
| Tomato | Bacterial spot, early blight, late blight, leaf mold, Septoria leaf spot, spider mites, target spot, yellow leaf curl virus, mosaic virus, healthy |

This is a two-stage classifier. A wrong plant prediction routes the image to
the wrong crop-specific model and may affect the disease result. Confidence
scores are model outputs and are not calibrated probabilities.

## Data preprocessing and model training

Training and preprocessing notebooks are provided for development; training
is optional because the trained models are included.

`train.ipynb` contains the data audit and training workflows:

1. Read images from class folders in training and validation splits.
2. Accept supported JPEG/PNG images, check that they decode, and exclude
   images smaller than 32 pixels in either dimension.
3. Hash images with SHA-256 to identify exact duplicates. Conflicting-label
   duplicates are excluded; when an image is duplicated across splits, the
   training copy is retained instead of its validation copy.
4. Write a clean manifest and image audit reports. The original image files
   are not moved or deleted by this audit.
5. Decode as RGB, resize to 160 x 160 with antialiasing, and build shuffled,
   batched TensorFlow datasets.
6. Apply training-only flips, small rotations, zoom, and contrast changes;
   rescale pixels for MobileNetV2 and weight classes to address imbalance.
7. Train separate crop-specific classifiers using an ImageNet-pretrained
   MobileNetV2 feature extractor and a softmax classification head. Save the
   best validation checkpoint, apply early stopping, and print held-out test
   metrics.

The notebook also prepares a separate 15-crop plant classifier. It attempts
to create balanced splits of 300 training, 60 validation, and 60 test images
per plant after duplicate checks.

`transform.ipynb` converts Keras models to TensorFlow Lite and validates the
converted files with a TFLite interpreter. The Streamlit app loads `.keras`
models; the mobile folder contains separate `.tflite` assets.

### Data availability

The original training datasets are not included in Git. Local folders such
as `data/`, `dataforclassifier/`, and `plant_name_small_data/` are ignored by
`.gitignore`. To retrain models, obtain the datasets separately and update
the notebook paths: the notebooks contain machine-specific paths such as
`/home/awais/ANN_PROJECT`.

The checked-in [test_data/](test_data/) directory has five example images
for every disease/healthy class and five for each plant-classifier label.
`test_data/selection_manifest.csv` records the source path and split. Where
the dataset test split had fewer than five images for a class, examples were
supplemented from validation or training data; this folder is for app checks,
not a strictly held-out evaluation benchmark.

## Mobile app status and behavior

The mobile project is in `MOBILE_APP/`. The main screen offers a photo picker
and camera capture, displays a preview, and shows a prediction result.

Important differences from the web app:

- The current main screen calls the configured Hugging Face Space API through
  `src/services/apiService.js`. That service uploads the photo, so this path
  requires a network connection and sends the image to the hosted service.
- Native TensorFlow Lite code and model assets are also present. The local
  model assets cover a nine-crop subset, and `src/services/predictionService.js`
  contains a TFLite prediction pipeline; the current `App.js` screen does not
  call that pipeline.
- `App.js` currently refers to `tfReady` in the image-picker button props,
  but does not declare it. The mobile app has not been build-validated and
  may need this issue fixed before the screen runs.
- Some older mobile notes describe a simulated or offline flow and do not
  match the current `App.js` API call path. Treat the status above as current.

## Repository layout

```text
app.py                 Streamlit web application
models/                Keras models, TFLite exports, and class-label JSON
flowchart.png          Web classification flow diagram
app_screen.jpeg        Mobile app UI screenshot
test_data/             Example images and source-selection manifest
train.ipynb            Data audit, preprocessing, and model training
transform.ipynb        Keras-to-TFLite conversion and checks
MOBILE_APP/            React Native client and Android project
requirements.txt       Python app and notebook dependencies
```

## Requirements

### Streamlit app and notebooks

- 64-bit Python 3.12.
- Internet access for the initial Python package installation.
- CPU is sufficient for inference; an NVIDIA GPU is not required.
- Allow several GB of disk space for the repository and Python environment.
  The model and example-image assets are large.

The main dependencies are TensorFlow 2.20.0 (including `tf.keras`), Streamlit
1.52.1, NumPy 2.3.5, and Pillow 12.0.0. The requirements file also includes
scikit-learn, IPython, ipywidgets, JupyterLab, and ipykernel for the notebooks.

### Android mobile app

- Node.js 20 LTS is recommended (the package declares Node.js 18 or newer).
- JDK 17 and Android Studio with Android SDK Platform/Build Tools 34.
- Android NDK 25.1.8937393, as configured by the Android Gradle project.
- An Android emulator or a USB-debugging-enabled Android device.
- Network access for the current hosted-API prediction path.

The checked-in native project targets Android. An iOS native project is not
included or validated.

## Setup and run: Streamlit web app

### Windows (PowerShell)

Install Git and 64-bit Python 3.12, then run:

```powershell
git clone https://github.com/MuhammadAwais45/CROP_GUARD.git
cd CROP_GUARD
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
python -m streamlit run app.py
```

If PowerShell blocks environment activation, allow it for the current process:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\.venv\Scripts\Activate.ps1
```

### macOS or Linux

Install Git and Python 3.12, then run:

```bash
git clone https://github.com/MuhammadAwais45/CROP_GUARD.git
cd CROP_GUARD
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
python -m streamlit run app.py
```

### In Github Workspace


```bash
# Install Python 3.12 and venv
sudo apt update
sudo apt install -y python3.12 python3.12-venv python3.12-dev

# Create virtual environment
python3.12 -m venv .venv

# Activate it
source .venv/bin/activate

# Upgrade pip
python -m pip install --upgrade pip

# Install requirements
pip install -r requirements.txt

```

Open the local URL printed by Streamlit (normally
`http://localhost:8501`). Keep the terminal running while using the app.
Press Ctrl+C to stop it.

### Open the notebooks

After installing the requirements and obtaining/configuring the data:

```bash
jupyter lab
```

## Setup and run: React Native Android app

From the repository root, install Node.js, JDK 17, Android Studio and the SDK
components listed above. Then, in PowerShell:

```powershell
cd MOBILE_APP
npm ci
```

Create `android\local.properties` locally and set `sdk.dir` to the installed
Android SDK. For a default Windows SDK location, the file can contain:

```properties
sdk.dir=C:\\Users\\YOUR_USERNAME\\AppData\\Local\\Android\\Sdk
```

The debug keystore is intentionally not committed. The checked-in Gradle
configuration expects `android\app\debug.keystore`; generate a local debug key
with the JDK `keytool` if needed:

```powershell
keytool -genkeypair -v -keystore android\app\debug.keystore `
  -storepass android -alias androiddebugkey -keypass android `
  -dname "CN=Android Debug,O=Android,C=US" `
  -keyalg RSA -keysize 2048 -validity 10000
```

Start Metro in one terminal and launch Android from another:

```powershell
npm start
```

```powershell
npm run android
```

Keep `local.properties` and the generated keystore local; they are machine-
specific and ignored by Git. Do not run `setup-windows.ps1` as a normal setup
step: it replaces the existing native Android folder and can remove the
checked-in native module and model assets.

## Privacy and limitations

The Streamlit web app loads models locally on the machine running Streamlit.
The current React Native API path uploads selected images to the configured
hosted Hugging Face service; do not use it for private images unless that
service's data handling is acceptable. The bundled TFLite assets are not
currently called by the main React Native screen.

Both model outputs can be affected by image quality, lighting, backgrounds,
camera differences, and crops or conditions not represented in training data.
Use predictions as guidance only, not as a definitive diagnosis.
