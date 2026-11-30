# utils/rag.py
import re
from functools import lru_cache
from typing import Any, Dict, List, Tuple

from langchain_chroma import Chroma
from langchain_huggingface import HuggingFaceEmbeddings
EMBEDDING_MODEL = "BAAI/bge-small-en-v1.5"

DB_DIR = "./chroma_db"

# Collections that actually contain guideline chunks (see build_rag_db.py).
# "general_medicine" has no documents of its own, so cases routed there are
# answered from the best matches across all of these.
KNOWLEDGE_BASE_SPECIALTIES = [
    "cardiology",
    "critical_care",
    "dermatology",
    "endocrinology",
    "gastroenterology",
    "neurology",
    "pharmacology",
    "pulmonology",
]

TOP_K = 5
SNIPPET_CHARS = 260


@lru_cache(maxsize=1)
def get_embeddings() -> HuggingFaceEmbeddings:
    """Load the embedding model only when a retrieval request needs it."""
    return HuggingFaceEmbeddings(model_name=EMBEDDING_MODEL)


_VECTORSTORES: Dict[str, Chroma] = {}


def _vectorstore(collection_name: str) -> Chroma:
    """One cached Chroma client per collection."""
    if collection_name not in _VECTORSTORES:
        _VECTORSTORES[collection_name] = Chroma(
            collection_name=collection_name,
            embedding_function=get_embeddings(),
            persist_directory=DB_DIR,
        )
    return _VECTORSTORES[collection_name]


def get_retriever_for_specialty(specialty: str):
    """
    Connects to the specific ChromaDB collection for the routed department.
    """
    if specialty not in ["cardiology", "general_medicine"]:
        print(f"⚠️ Warning: Unknown specialty '{specialty}'. Defaulting to general_medicine.")
        specialty = "general_medicine"

    return _vectorstore(specialty).as_retriever(search_kwargs={"k": TOP_K})


def _is_reference_list(text: str) -> bool:
    """True for bibliography-style chunks (citations of papers), which make poor evidence."""
    starts_like_reference = bool(re.match(r"\s*\d{1,3}\.\s+[A-Z][\w'-]+ [A-Z]{1,3}[,.]", text))
    year_volume_refs = len(re.findall(r"(?:19|20)\d{2};\d", text))
    return starts_like_reference or text.count("et al") >= 2 or year_volume_refs >= 2


def _search(query: str, specialty: str, k: int = TOP_K) -> List[Tuple[Any, float]]:
    """
    Returns the k closest (document, distance) pairs. A specialty with its own collection is
    searched on its own; anything else (e.g. general_medicine) searches every collection and
    keeps the overall best matches. Lower distance = more relevant.
    """
    names = [specialty] if specialty in KNOWLEDGE_BASE_SPECIALTIES else KNOWLEDGE_BASE_SPECIALTIES

    def run(collection_names: List[str]) -> List[Tuple[Any, float]]:
        hits: List[Tuple[Any, float]] = []
        for name in collection_names:
            try:
                found = _vectorstore(name).similarity_search_with_score(query, k=k + 3)
            except Exception as e:  # one broken collection shouldn't sink the whole search
                print(f"--- ⚠️ Search failed for '{name}': {str(e)[:100]} ---")
                continue
            if found:
                hits.extend(h for h in found if not _is_reference_list(h[0].page_content))
        return sorted(hits, key=lambda pair: pair[1])[:k]

    results = run(names)
    if not results and names != KNOWLEDGE_BASE_SPECIALTIES:
        results = run(KNOWLEDGE_BASE_SPECIALTIES)
    return results


def _doc_to_source(doc) -> Dict[str, Any]:
    """Turns a retrieved chunk into a small, display-ready citation."""
    meta = doc.metadata or {}
    full_title = meta.get("title") or re.sub(r"\.pdf$", "", meta.get("source_file", "Clinical guideline"))
    full_title = re.sub(r"_Complete$", "", full_title).replace("_", " ")
    parts = [p.strip() for p in full_title.split(" - ") if p.strip()]
    snippet = " ".join(doc.page_content.split())
    if len(snippet) > SNIPPET_CHARS:
        snippet = snippet[:SNIPPET_CHARS].rsplit(" ", 1)[0] + "…"

    page_label = meta.get("page_label")
    return {
        "title": parts[0] if parts else full_title,
        "publisher": parts[-1] if len(parts) > 1 else "",
        "specialty": meta.get("specialty", ""),
        "page": int(page_label) if str(page_label).isdigit() else None,
        "snippet": snippet,
    }


def retrieve_medical_context_with_sources(symptoms: str, specialty: str) -> Tuple[str, List[Dict[str, Any]]]:
    """
    Searches the guideline knowledge base and returns:
      - a string of excerpts to inject into the LLM prompt, and
      - a de-duplicated list of the sources those excerpts came from (for citations).
    """
    print(f"--- 🔍 Searching {specialty} guidelines for: '{symptoms}' ---")

    try:
        hits = _search(symptoms, specialty)

        if not hits:
            return "No specific guidelines retrieved.", []

        context_parts: List[str] = []
        sources: List[Dict[str, Any]] = []
        seen = set()
        for i, (doc, _score) in enumerate(hits):
            context_parts.append(f"Guideline Excerpt {i + 1}:\n{doc.page_content}")
            src = _doc_to_source(doc)
            key = (src["title"], src["page"])
            if key not in seen:
                seen.add(key)
                sources.append(src)

        print("--- ✅ Retrieval Successful ---")
        return "\n\n".join(context_parts), sources

    except Exception as e:
        print(f"--- ❌ RAG Retrieval Error: {e} ---")
        return "Standard medical guidelines apply. (Error retrieving context)", []


def retrieve_medical_context(symptoms: str, specialty: str) -> str:
    """
    Takes the patient's symptoms, searches the relevant database,
    and formats the results into a string for the LLM prompt.
    """
    return retrieve_medical_context_with_sources(symptoms, specialty)[0]
