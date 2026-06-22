import threading
from collections import defaultdict
from dataclasses import dataclass

import cv2
import numpy as np
from ultralytics import YOLO


VEHICLE_CLASS_MAP: dict[int, str] = {
    2: "Mobil",       # COCO car
    3: "Motor",       # COCO motorcycle
    5: "Bus",         # COCO bus
    7: "Truk",        # COCO truck
}

LABEL_COLORS: dict[str, tuple[int, int, int]] = {
    "Motor": (255, 148, 41),
    "Mobil": (52, 211, 153),
    "Bus": (34, 197, 251),
    "Truk": (168, 85, 247),
}


@dataclass
class VehicleDetection:
    vehicle_type: str
    confidence: float
    box: tuple[int, int, int, int]


class VehicleDetector:
    """Pembungkus YOLO dengan pemuatan malas agar /health tetap ringan."""

    def __init__(self, model_path: str, confidence_threshold: float = 0.35) -> None:
        self.model_path = model_path
        self.confidence_threshold = confidence_threshold
        self._model: YOLO | None = None
        self._load_lock = threading.Lock()
        self._inference_lock = threading.Lock()

    @property
    def is_loaded(self) -> bool:
        return self._model is not None

    def _get_model(self) -> YOLO:
        if self._model is None:
            with self._load_lock:
                if self._model is None:
                    self._model = YOLO(self.model_path)
        return self._model

    def detect_and_annotate(self, frame: np.ndarray) -> tuple[np.ndarray, list[VehicleDetection]]:
        """Deteksi kategori kendaraan MVP dan gambar kotak pembatas pada salinan frame."""
        model = self._get_model()
        with self._inference_lock:
            result = model(frame, imgsz=640, conf=self.confidence_threshold, verbose=False)[0]

        annotated = frame.copy()
        detections: list[VehicleDetection] = []
        boxes = result.boxes
        if boxes is None:
            return annotated, detections

        for box in boxes:
            class_id = int(box.cls[0].item())
            vehicle_type = VEHICLE_CLASS_MAP.get(class_id)
            if vehicle_type is None:
                continue
            confidence = float(box.conf[0].item())
            x1, y1, x2, y2 = (int(value) for value in box.xyxy[0].tolist())
            detection = VehicleDetection(vehicle_type=vehicle_type, confidence=confidence, box=(x1, y1, x2, y2))
            detections.append(detection)
            self._draw_detection(annotated, detection)

        self._draw_summary(annotated, detections)
        return annotated, detections

    @staticmethod
    def summarize(detections: list[VehicleDetection]) -> tuple[dict[str, int], dict[str, float]]:
        counts = {"Motor": 0, "Mobil": 0, "Bus": 0, "Truk": 0}
        confidences: defaultdict[str, list[float]] = defaultdict(list)
        for detection in detections:
            counts[detection.vehicle_type] += 1
            confidences[detection.vehicle_type].append(detection.confidence)
        averages = {category: sum(values) / len(values) for category, values in confidences.items() if values}
        return counts, averages

    @staticmethod
    def _draw_detection(frame: np.ndarray, detection: VehicleDetection) -> None:
        x1, y1, x2, y2 = detection.box
        color = LABEL_COLORS[detection.vehicle_type]
        cv2.rectangle(frame, (x1, y1), (x2, y2), color, 2)
        label = f"{detection.vehicle_type} {detection.confidence * 100:.0f}%"
        (label_width, label_height), baseline = cv2.getTextSize(label, cv2.FONT_HERSHEY_SIMPLEX, 0.55, 2)
        label_y = max(y1, label_height + baseline + 8)
        cv2.rectangle(frame, (x1, label_y - label_height - baseline - 7), (x1 + label_width + 10, label_y), color, -1)
        cv2.putText(frame, label, (x1 + 5, label_y - baseline - 4), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (15, 23, 42), 2, cv2.LINE_AA)

    @staticmethod
    def _draw_summary(frame: np.ndarray, detections: list[VehicleDetection]) -> None:
        counts, _ = VehicleDetector.summarize(detections)
        text = f"Kendaraan: {sum(counts.values())} | Motor: {counts['Motor']} | Mobil: {counts['Mobil']} | Bus: {counts['Bus']} | Truk: {counts['Truk']}"
        overlay = frame.copy()
        cv2.rectangle(overlay, (0, 0), (frame.shape[1], 37), (15, 23, 42), -1)
        cv2.addWeighted(overlay, 0.80, frame, 0.20, 0, frame)
        cv2.putText(frame, text, (12, 24), cv2.FONT_HERSHEY_SIMPLEX, 0.52, (248, 250, 252), 1, cv2.LINE_AA)
