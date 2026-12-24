from odoo.http import request


def ok(data=None, status=200):
    return request.make_json_response(
        {'success': True, 'data': data, 'error': None}, status=status)


def fail(code, message, status=400):
    return request.make_json_response(
        {'success': False, 'data': None, 'error': {'code': code, 'message': message}},
        status=status)