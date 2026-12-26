# CropGuard

CropGuard is a Streamlit application that predicts a plant species from a leaf
image, then uses a crop-specific model to predict a disease or healthy
condition. It supports Apple, Banana, Cherry, Corn (Maize), Cucumber, Eggplant,
Grape, Lemon, Orange, Peach, Pepper, Potato, Strawberry, Sugarcane, and Tomato.

The repository includes the trained Keras models and their class-label files in
`models/`. The app resizes uploaded images to 160 x 160 pixels and reports the
predicted crop, condition, and model confidence. Predictions are estimates, not
a definitive plant-health diagnosis.

## How it works

1. Upload a JPG, JPEG, or PNG leaf image.
2. The plant classifier predicts which of the 15 supported crops is shown.
3. The matching crop-specific disease model predicts a condition.
4. The app displays the uploaded image, predicted crop and condition, and both
   confidence scores.

![CropGuard plant and crop disease detection flowchart](flowchart.png)

## Requirements

- 64-bit Python 3.12 (the models and dependency versions were developed with
  Python 3.12).
- Internet access during the initial package installation.
- Approximately 1 GB of free disk space for the repository, Python environment,
  and model files. The checked-in model files alone are about 288 MB.

The app runs on the CPU; an NVIDIA GPU is not required. TensorFlow/Keras,
NumPy, Pillow, and Streamlit are used by the app. The requirements file also
includes the libraries used by the training and preprocessing notebooks.
Keras is provided through TensorFlow's `tf.keras` dependency.

## Setup and run

### Windows (PowerShell)

Install Python 3.12 (64-bit) and Git if they are not already installed. Then run:

```powershell
git clone https://github.com/MuhammadAwais45/CROP_GUARD.git
cd CROP_GUARD
py -3.12 --version
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
python -m streamlit run app.py
```

If PowerShell blocks virtual-environment activation, allow it for the current
PowerShell process and activate again:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\.venv\Scripts\Activate.ps1
```

### macOS or Linux

Install Python 3.12 and Git, then run:

```bash
git clone https://github.com/MuhammadAwais45/CROP_GUARD.git
cd CROP_GUARD
python3.12 --version
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
python -m streamlit run app.py
```

### In github Workspace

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


Streamlit prints a local URL (normally `http://localhost:8501`) to open in a
browser. Keep the terminal running while using the app. To stop it, press
Ctrl+C.

Use a separate virtual environment for this project. If an installation fails,
confirm that Python 3.12 is active (`python --version`) and that the machine has
internet access, then retry the `pip install` command.

## Notebooks and datasets

`train.ipynb` and `transform.ipynb` contain training and preprocessing work.
Open them after installing the requirements with:

```bash
jupyter lab
```

The training datasets are not included in this repository; dataset directories
are intentionally excluded from Git. Notebook training therefore requires
obtaining the datasets separately and updating any dataset paths in the
notebooks for the local computer. This is not required to run the Streamlit
application because its trained models are included in `models/`.
