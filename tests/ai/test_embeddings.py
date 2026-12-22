from pathlib import Path

import numpy as np
import pymupdf
import pytest

from ai.embeddings import DIMENSION, embed


@pytest.mark.parametrize("store,days", [("north", 14), ("south", 30)])
def test_policy_similarity(store, days):
    path = Path(__file__).resolve().parents[2] / "data" / "samples" / store / "policy.pdf"
    with pymupdf.open(path) as pdf:
        returns, shipping = [page.get_text() for page in pdf]
    assert f"within {days} days of delivery" in returns
    assert "tracking link" in shipping
    vectors = embed([returns, shipping, "How long can I return a purchase?",
                     "When will my order ship?"])
    assert vectors.shape == (4, DIMENSION)
    np.testing.assert_allclose(np.linalg.norm(vectors, axis=1), 1, atol=1e-5)
    scores = vectors[2:] @ vectors[:2].T
    print(store, scores.round(3))
    assert scores[0, 0] > scores[0, 1]
    assert scores[1, 1] > scores[1, 0]


def test_blank_text():
    with pytest.raises(ValueError):
        embed([" "])
