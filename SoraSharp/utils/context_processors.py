from typing import Callable, Dict, List

from django.conf import settings
from django.http import HttpRequest

from SoraSharp.types import PagePart, Parts

CONTEXTS: Dict[str, Dict[Parts, List[Callable]]] = {}


def render_to(part: PagePart, uri: str) -> Callable:
    def decorator(view_func):
        contexts_uri = CONTEXTS.get(uri, {})
        contexts_uri_parts = contexts_uri.get(part, [])
        contexts_uri_parts.append(view_func)
        contexts_uri[part] = contexts_uri_parts
        CONTEXTS[uri] = contexts_uri

    return decorator


def context_processor(request: HttpRequest) -> Dict:
    raw_contexts = CONTEXTS.get(request.path, {})
    contexts = {}
    for part, funcs in raw_contexts.items():
        result_list = list()
        for func in funcs:
            module_name = func.__module__
            try:
                if module_name[:module_name.index('views') - 1] in settings.INSTALLED_APPS:
                    result_list.append(func(request))
            except ValueError:
                continue
        contexts[part] = result_list
    return contexts
