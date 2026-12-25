"""CPU inference for the same MiniLM model used by SentenceTransformer."""
from pathlib import Path

import numpy as np
import onnxruntime as ort
from tokenizers import Tokenizer


class OffsetTokenizer:
    def __init__(self, tokenizer):
        self.tokenizer = tokenizer

    def num_special_tokens_to_add(self, pair=False):
        return self.tokenizer.num_special_tokens_to_add(pair)

    def __call__(self, text, *, add_special_tokens=False, **kwargs):
        encoded = self.tokenizer.encode(text, add_special_tokens=add_special_tokens)
        return {"offset_mapping": encoded.offsets}


class OnnxEncoder:
    max_seq_length = 256

    def __init__(self, directory):
        directory = Path(directory)
        offsets = Tokenizer.from_file(str(directory / "tokenizer.json"))
        offsets.no_truncation()
        offsets.no_padding()
        self.tokenizer = OffsetTokenizer(offsets)
        self.batch_tokenizer = Tokenizer.from_file(str(directory / "tokenizer.json"))
        self.batch_tokenizer.enable_truncation(max_length=self.max_seq_length)
        self.batch_tokenizer.no_padding()
        options = ort.SessionOptions()
        options.intra_op_num_threads = 1
        options.inter_op_num_threads = 1
        self.session = ort.InferenceSession(
            str(directory / "model.onnx"), sess_options=options,
            providers=["CPUExecutionProvider"],
        )

    def encode(self, texts, *, normalize_embeddings=True, convert_to_numpy=True):
        batches = []
        for start in range(0, len(texts), 16):
            encoded = self.batch_tokenizer.encode_batch(texts[start:start + 16])
            width = max(len(item.ids) for item in encoded)
            ids = np.zeros((len(encoded), width), dtype=np.int64)
            mask = np.zeros_like(ids)
            types = np.zeros_like(ids)
            for row, item in enumerate(encoded):
                length = len(item.ids)
                ids[row, :length] = item.ids
                mask[row, :length] = item.attention_mask
                types[row, :length] = item.type_ids
            inputs = {"input_ids": ids, "attention_mask": mask, "token_type_ids": types}
            inputs = {entry.name: inputs[entry.name] for entry in self.session.get_inputs()}
            hidden = self.session.run(None, inputs)[0]
            weights = mask[..., None].astype(np.float32)
            pooled = (hidden * weights).sum(axis=1) / weights.sum(axis=1).clip(min=1)
            if normalize_embeddings:
                pooled /= np.linalg.norm(pooled, axis=1, keepdims=True).clip(min=1e-12)
            batches.append(pooled)
        return np.concatenate(batches, axis=0)
