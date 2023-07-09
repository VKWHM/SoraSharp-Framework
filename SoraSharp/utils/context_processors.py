CONTEXTS = {}


def render_to(part, uri):
    def decorator(view_func):
        contexts_uri = CONTEXTS.get(uri, {})
        contexts_uri_parts = contexts_uri.get(part, [])
        contexts_uri_parts.append(view_func)
        contexts_uri[part] = contexts_uri_parts
        CONTEXTS[uri] = contexts_uri

    return decorator


def context_processor(request):
    raw_contexts = CONTEXTS.get(request.path, {})
    contexts = {}
    for part, funcs in raw_contexts.items():
        contexts[part] = [func(request) for func in funcs]
    return contexts

