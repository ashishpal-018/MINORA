from typing import Any

from sklearn.metrics import accuracy_score, f1_score, mean_absolute_error, r2_score


def evaluate_predictions(task_type: str, expected: Any, predicted: Any) -> dict[str, float | None]:
    if task_type == "classification":
        return {
            "accuracy": float(accuracy_score(expected, predicted)),
            "f1_weighted": float(f1_score(expected, predicted, average="weighted", zero_division=0)),
        }
    metrics: dict[str, float | None] = {"mae": float(mean_absolute_error(expected, predicted))}
    metrics["r2"] = (
        float(r2_score(expected, predicted))
        if len(expected) > 1 and len(set(expected)) > 1
        else None
    )
    return metrics
