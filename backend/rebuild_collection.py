"""
Rebuild ONE specialty collection in ./chroma_db from its source PDFs, leaving every other
collection untouched (build_rag_db.py, by contrast, wipes the whole database).

Use this if a collection stops answering searches (e.g. "Error creating hnsw segment reader").
Uses the same chunking and metadata as build_rag_db.py.

    python rebuild_collection.py dermatology

Stop the backend first, then restart it afterwards.
"""
import os
import sys
import uuid

import chromadb
from langchain_chroma import Chroma
from langchain_community.document_loaders import PyPDFDirectoryLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter

from build_rag_db import CHUNK_OVERLAP, CHUNK_SIZE, DATA_DIRS, DB_DIR, EMBEDDING_MODEL
from langchain_huggingface import HuggingFaceEmbeddings


def rebuild(specialty: str) -> None:
    if specialty not in DATA_DIRS:
        sys.exit(f"Unknown specialty '{specialty}'. Choose from: {', '.join(DATA_DIRS)}")

    documents = PyPDFDirectoryLoader(DATA_DIRS[specialty]).load()
    if not documents:
        sys.exit(f"No PDFs found in {DATA_DIRS[specialty]} - nothing to rebuild, collection left untouched.")

    chunks = RecursiveCharacterTextSplitter(
        chunk_size=CHUNK_SIZE, chunk_overlap=CHUNK_OVERLAP, add_start_index=True
    ).split_documents(documents)
    for chunk in chunks:
        chunk.metadata["specialty"] = specialty
        chunk.metadata["source_file"] = os.path.basename(chunk.metadata.get("source", ""))
        chunk.metadata["page"] = chunk.metadata.get("page", -1)
        chunk.metadata["chunk_id"] = str(uuid.uuid4())

    # Only drop the old collection once the new chunks are ready to be written.
    client = chromadb.PersistentClient(path=DB_DIR)
    try:
        before = client.get_collection(specialty).count()
        client.delete_collection(specialty)
    except Exception:
        before = 0

    Chroma.from_documents(
        documents=chunks,
        embedding=HuggingFaceEmbeddings(model_name=EMBEDDING_MODEL, encode_kwargs={"normalize_embeddings": True}),
        collection_name=specialty,
        persist_directory=DB_DIR,
    )
    print(f"Rebuilt '{specialty}': {before} -> {len(chunks)} chunks from {len(documents)} pages.")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    rebuild(sys.argv[1])
