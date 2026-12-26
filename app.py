import json
from html import escape
from pathlib import Path

import numpy as np
import streamlit as st
import streamlit.components.v1 as components
import tensorflow as tf
from PIL import Image


MODEL_ROOT = Path(__file__).resolve().parent / "models"
IMAGE_SIZE = (160, 160)


def format_label(label: str) -> str:
    return (
        label.replace("_", " ")
        .replace(",", "")
        .replace("(", "")
        .replace(")", "")
        .strip()
        .title()
    )


def build_flowchart_html(
    plant_names: tuple[str, ...],
    disease_models: dict[str, tuple[Path, tuple[str, ...], str]],
) -> str:
    model_cards = []
    for plant_name in plant_names:
        _, disease_names, crop_name = disease_models[plant_name.casefold()]
        conditions = [
            format_label(name.split("___", maxsplit=1)[1])
            for name in disease_names
        ]
        if not any(condition.casefold() == "healthy" for condition in conditions):
            conditions.append("Healthy (not modeled)")
        condition_items = "".join(
            f"<li>{escape(condition)}</li>" for condition in conditions
        )
        model_cards.append(
            f"""
            <div class="model-node">
              <div class="port"></div>
              <article class="model-card">
                <h3>{escape(format_label(crop_name))} Model</h3>
                <ul>{condition_items}</ul>
              </article>
              <div class="port"></div>
            </div>
            """
        )

    return f"""
    <!doctype html>
    <html>
      <head>
        <style>
          * {{ box-sizing: border-box; }}
          body {{
            margin: 0;
            padding: 12px;
            color: #172b4d;
            background: #ffffff;
            font-family: Arial, sans-serif;
          }}
          .flowchart {{ text-align: center; }}
          .title {{
            margin: 4px 0 20px;
            color: #172b4d;
            font-size: 22px;
          }}
          .flow-block {{
            width: min(390px, 94%);
            margin: 0 auto;
            padding: 12px 16px;
            border: 2px solid #3569a8;
            border-radius: 12px;
            background: #fff;
          }}
          .flow-block strong {{ display: block; margin-bottom: 4px; }}
          .down-arrow {{
            height: 38px;
            color: #183f73;
            font-size: 28px;
            line-height: 38px;
          }}
          .model-group {{
            position: relative;
            padding: 22px 10px 12px;
            border: 2px solid #404040;
            border-radius: 10px;
            text-align: left;
          }}
          .group-label {{
            position: absolute;
            top: -13px;
            left: 18px;
            padding: 2px 8px;
            color: #172b4d;
            background: #fff;
            font-weight: 700;
          }}
          .model-scroll {{ overflow-x: auto; }}
          .model-row {{
            position: relative;
            display: grid;
            grid-auto-flow: column;
            grid-auto-columns: 178px;
            gap: 14px;
            width: max-content;
            min-width: 100%;
            padding: 0 8px;
          }}
          .model-row::before,
          .model-row::after {{
            position: absolute;
            right: 8px;
            left: 8px;
            height: 4px;
            border-radius: 4px;
            background: #183f73;
            content: "";
          }}
          .model-row::before {{ top: 0; }}
          .model-row::after {{ bottom: 0; }}
          .model-node {{
            display: grid;
            grid-template-rows: 30px 1fr 30px;
            min-width: 0;
          }}
          .port {{ position: relative; }}
          .port::before {{
            position: absolute;
            top: 0;
            bottom: 8px;
            left: 50%;
            border-left: 2px solid #183f73;
            content: "";
          }}
          .port::after {{
            position: absolute;
            bottom: 0;
            left: calc(50% - 5px);
            border-top: 8px solid #183f73;
            border-right: 5px solid transparent;
            border-left: 5px solid transparent;
            content: "";
          }}
          .model-card {{
            min-height: 104px;
            padding: 10px;
            border: 2px solid #3569a8;
            border-radius: 12px;
            background: #fff;
          }}
          .model-card h3 {{
            margin: 0 -2px 8px;
            padding-bottom: 7px;
            border-bottom: 1px solid #c9d5e5;
            color: #183f73;
            font-size: 14px;
            text-transform: uppercase;
          }}
          .model-card ul {{
            margin: 0;
            padding-left: 16px;
            color: #25364d;
            font-size: 12px;
            line-height: 1.4;
            text-align: left;
          }}
          .model-card li {{ overflow-wrap: anywhere; }}
          @media (max-width: 600px) {{
            body {{ padding: 6px; }}
            .title {{ font-size: 18px; }}
          }}
        </style>
      </head>
      <body>
        <main class="flowchart">
          <h2 class="title">PLANT &amp; CROP DISEASE DETECTION SYSTEM</h2>
          <div class="flow-block"><strong>USER</strong></div>
          <div class="down-arrow">&darr;</div>
          <div class="flow-block">
            <strong>INPUT IMAGE</strong>
            Upload plant leaf
          </div>
          <div class="down-arrow">&darr;</div>
          <div class="flow-block">
            <strong>PLANT CLASSIFIER MODEL</strong>
            Identifies plant type
          </div>
          <div class="down-arrow">&darr;</div>
          <div class="flow-block">
            <strong>PREDICTED PLANT CATEGORY</strong>
            Selects one of {len(plant_names)} crop models
          </div>
          <div class="down-arrow">&darr;</div>
          <section class="model-group">
            <div class="group-label">
              {len(plant_names)} Crop-Specific Disease Models
            </div>
            <div class="model-scroll">
              <div class="model-row">{''.join(model_cards)}</div>
            </div>
          </section>
          <div class="down-arrow">&darr;</div>
          <div class="flow-block">
            <strong>DISEASE PREDICTION</strong>
            Disease name &middot; Healthy / Diseased &middot; Confidence
          </div>
          <div class="down-arrow">&darr;</div>
          <div class="flow-block">
            <strong>DISPLAY RESULTS</strong>
            Plant image, condition, and prediction confidence
          </div>
        </main>
      </body>
    </html>
    """


def discover_models() -> tuple[
    dict[str, tuple[Path, tuple[str, ...], str]],
    Path,
    tuple[str, ...],
]:
    if not MODEL_ROOT.is_dir():
        raise FileNotFoundError(f"Model folder not found: {MODEL_ROOT}")

    disease_models: dict[str, tuple[Path, tuple[str, ...], str]] = {}
    plant_classifiers: list[tuple[Path, tuple[str, ...]]] = []

    for model_dir in sorted(path for path in MODEL_ROOT.iterdir() if path.is_dir()):
        model_path = model_dir / "mobilenetv2.keras"
        class_names_path = model_dir / "class_names.json"
        plant_names_path = model_dir / "plant_names.json"

        if class_names_path.is_file():
            if not model_path.is_file():
                raise FileNotFoundError(f"Missing disease model: {model_path}")
            class_names = json.loads(class_names_path.read_text(encoding="utf-8"))
            if (
                not isinstance(class_names, list)
                or not class_names
                or any(
                    not isinstance(name, str)
                    or "___" not in name
                    or not all(name.split("___", maxsplit=1))
                    for name in class_names
                )
            ):
                raise ValueError(f"Invalid disease labels in {class_names_path}")

            crop_names = {
                name.split("___", maxsplit=1)[0]
                for name in class_names
            }
            if len(crop_names) != 1:
                raise ValueError(f"Mixed crop labels in {class_names_path}")
            crop_name = next(iter(crop_names))
            crop_key = crop_name.casefold()
            if crop_key in disease_models:
                raise ValueError(f"Multiple disease models found for {crop_name}")
            disease_models[crop_key] = (
                model_path,
                tuple(class_names),
                crop_name,
            )

        if plant_names_path.is_file():
            if not model_path.is_file():
                raise FileNotFoundError(f"Missing plant classifier: {model_path}")
            plant_names = json.loads(plant_names_path.read_text(encoding="utf-8"))
            if (
                not isinstance(plant_names, list)
                or not plant_names
                or any(not isinstance(name, str) or not name for name in plant_names)
                or len({name.casefold() for name in plant_names}) != len(plant_names)
            ):
                raise ValueError(f"Invalid plant labels in {plant_names_path}")
            plant_classifiers.append((model_path, tuple(plant_names)))

    available_crops = set(disease_models)
    complete_classifiers = [
        (model_path, labels)
        for model_path, labels in plant_classifiers
        if {name.casefold() for name in labels} == available_crops
    ]
    if not complete_classifiers:
        raise ValueError("No plant classifier covers every crop disease model.")

    classifier_path, plant_names = max(
        complete_classifiers,
        key=lambda item: len(item[1]),
    )
    return disease_models, classifier_path, plant_names


@st.cache_resource
def load_plant_classifier(model_path: str) -> tf.keras.Model:
    return tf.keras.models.load_model(model_path, compile=False)


@st.cache_resource(max_entries=2)
def load_disease_model(model_path: str) -> tf.keras.Model:
    return tf.keras.models.load_model(model_path, compile=False)


st.set_page_config(page_title="Plant Disease Classifier", layout="centered")
st.title("Plant Disease Classifier")
st.write(
    "Upload a leaf photo. The app identifies the plant, then checks for a "
    "possible disease or healthy condition."
)

disease_models, plant_classifier_path, plant_names = discover_models()
uploaded_image = st.file_uploader(
    "Choose a leaf image",
    type=("jpg", "jpeg", "png"),
)

if st.button("Analyze image", type="primary"):
    if uploaded_image is None:
        st.warning("Choose an image first.")
    else:
        with Image.open(uploaded_image) as opened_image:
            image = opened_image.convert("RGB")

        image_array = np.asarray(image, dtype=np.float32)
        image_array = tf.image.resize(image_array, IMAGE_SIZE, antialias=True).numpy()
        model_input = image_array[None, ...]

        plant_model = load_plant_classifier(str(plant_classifier_path))
        plant_probabilities = plant_model.predict(model_input, verbose=0)[0]
        if len(plant_probabilities) != len(plant_names):
            raise ValueError(
                f"Plant classifier returned {len(plant_probabilities)} scores "
                f"for {len(plant_names)} labels."
            )

        plant_index = int(np.argmax(plant_probabilities))
        plant_name = plant_names[plant_index]
        disease_model_path, disease_names, _ = disease_models[plant_name.casefold()]
        disease_model = load_disease_model(str(disease_model_path))
        disease_probabilities = disease_model.predict(model_input, verbose=0)[0]
        if len(disease_probabilities) != len(disease_names):
            raise ValueError(
                f"Disease model returned {len(disease_probabilities)} scores "
                f"for {len(disease_names)} labels."
            )

        disease_index = int(np.argmax(disease_probabilities))
        disease_name = disease_names[disease_index].split("___", maxsplit=1)[1]
        left, right = st.columns(2)
        with left:
            st.image(image, caption="Uploaded image", use_container_width=True)
        with right:
            st.metric(
                "Detected crop",
                format_label(plant_name),
                f"{plant_probabilities[plant_index]:.1%} model confidence",
            )
            st.metric(
                "Predicted condition",
                format_label(disease_name),
                f"{disease_probabilities[disease_index]:.1%} model confidence",
            )
        st.caption(
            "Predictions are model estimates, not a definitive diagnosis. "
            "Image quality and lighting can affect results."
        )

st.divider()
components.html(
    build_flowchart_html(plant_names, disease_models),
    height=1120,
    scrolling=True,
)
