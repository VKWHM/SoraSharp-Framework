# from typing import Callable, Dict, List
#
# from django.conf import settings
# from django.http import HttpRequest
#
# from SoraSharp.types import Parts
#
# CONTEXTS: Dict[str, Dict[Parts, List[Callable]]] = {}
#
#
# def context_processor(request: HttpRequest) -> Dict:
#     raw_contexts = CONTEXTS.get(request.path, {})
#     contexts = {}
#     for part, funcs in raw_contexts.items():
#         result_list = list()
#         for func in funcs:
#             module_name = func.__module__
#             try:
#                 if module_name[:module_name.index('views') - 1] in settings.INSTALLED_APPS:
#                     result_list.append(func(request))
#             except ValueError:
#                 continue
#         contexts[part] = result_list
#     return contexts
