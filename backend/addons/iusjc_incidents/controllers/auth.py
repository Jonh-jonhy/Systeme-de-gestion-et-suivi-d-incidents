import datetime
from odoo import http
from odoo.http import request
from .helpers import ok, fail

class AuthController(http.Controller):

    @http.route('/api/auth/login', type='http', auth='none', methods=['POST'], csrf=False)
    def login(self, **kwargs):
        body = request.get_json_data()
        login = body.get('login')
        password = body.get('password')
        if not login or not password:
            return fail('missing_credentials', 'E-mail et mot de passe requis.', 400)
        try:
            credential = {'login': login, 'password': password, 'type': 'password'}
            auth_info = request.env['res.users'].authenticate(credential, {'interactive': False})
        except Exception:
            return fail('invalid_credentials', 'E-mail ou mot de passe incorrect.', 401)

        request.update_env(user=auth_info['uid'])
        expiration = datetime.datetime.now() + datetime.timedelta(days=30)
        token = request.env['res.users.apikeys']._generate('rpc', 'mobile', expiration)
        user = request.env.user
        return ok({
            'data': {
                'token': token,
                'user': {'id': user.id, 'name': user.name, 'role': user.iusjc_role},
            }
        })

    @http.route('/api/auth/me', type='http', auth='bearer', methods=['GET'])
    def me(self, **kwargs):
        user = request.env.user
        return ok({
            'data': {
                'id': user.id,
                'name': user.name,
                'email': user.email,
                'role': user.iusjc_role,
                'matricule': user.matricule or None,
                'room': user.room_id.display_name or None,
            },
        })