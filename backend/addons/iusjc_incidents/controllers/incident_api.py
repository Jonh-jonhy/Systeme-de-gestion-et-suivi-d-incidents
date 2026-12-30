import base64
import logging

from odoo import http
from odoo.exceptions import AccessError
from odoo.http import request
from .helpers import ok, fail

_logger = logging.getLogger(__name__)

STATUS_XMLIDS = {
    'new': 'iusjc_incidents.stage_iusjc_new',
    'assigned': 'iusjc_incidents.stage_iusjc_assigned',
    'in_progress': 'iusjc_incidents.stage_iusjc_in_progress',
    'resolved': 'iusjc_incidents.stage_iusjc_resolved',
    'closed': 'iusjc_incidents.stage_iusjc_closed',
}

STATUS_BY_XMLID = {xmlid: key for key, xmlid in STATUS_XMLIDS.items()}

MAX_IMAGES = 5
MAX_IMAGE_SIZE = 5 * 1024 * 1024

INTERVENTION_RESULT_LABELS = {
    'resolved': 'Le problème a été résolu.',
    'unresolved': "Le problème n'a pas pu être résolu.",
    'to_follow_up': 'Une nouvelle intervention est à prévoir.',
}


def _dt_iso(value):
    return value.strftime('%Y-%m-%dT%H:%M:%SZ') if value else None


def _serialize_history(incident, status_key):
    events = [{
        'key': 'created',
        'title': 'Incident déclaré',
        'description': 'Votre signalement a été enregistré et transmis à l’équipe technique.',
        'date': _dt_iso(incident.create_date),
        'done': True,
    }]

    interventions = request.env['iusjc.intervention'].search(
        [('incident_id', '=', incident.id)],
        order='assignment_date asc, id asc',
    )

    for intervention in interventions:
        technician = intervention.sudo().technician_id.name if intervention.technician_id else None
        events.append({
            'key': f'intervention_{intervention.id}_assigned',
            'title': 'Technicien affecté',
            'description': (
                f"Intervention confiée à {technician}."
                if technician
                else 'Un technicien a été affecté à votre incident.'
            ),
            'date': _dt_iso(intervention.assignment_date),
            'done': True,
        })

        if intervention.state == 'resolved' or intervention.end_date:
            events.append({
                'key': f'intervention_{intervention.id}_done',
                'title': 'Intervention terminée',
                'description': INTERVENTION_RESULT_LABELS.get(
                    intervention.result, 'L’intervention est terminée.'
                ),
                'date': _dt_iso(intervention.end_date or intervention.write_date),
                'done': True,
            })
        elif intervention.state == 'in_progress':
            events.append({
                'key': f'intervention_{intervention.id}_in_progress',
                'title': 'Intervention en cours',
                'description': 'Le technicien travaille sur votre incident.',
                'date': _dt_iso(intervention.assignment_date),
                'done': False,
            })
        else:
            events.append({
                'key': f'intervention_{intervention.id}_pending',
                'title': 'Intervention à venir',
                'description': 'Le technicien affecté n’a pas encore commencé l’intervention.',
                'date': _dt_iso(intervention.assignment_date),
                'done': False,
            })

    if not interventions:
        if status_key in ('resolved', 'closed'):
            events.append({
                'key': 'resolved',
                'title': 'Incident résolu' if status_key == 'resolved' else 'Incident clôturé',
                'description': 'Votre incident a été traité par l’équipe technique.',
                'date': _dt_iso(incident.write_date),
                'done': True,
            })
        else:
            events.append({
                'key': 'awaiting_assignment',
                'title': 'En attente de prise en charge',
                'description': 'L’équipe technique n’a pas encore affecté de technicien.',
                'date': None,
                'done': False,
            })
    elif status_key == 'closed':
        events.append({
            'key': 'closed',
            'title': 'Incident clôturé',
            'description': 'Votre incident est clôturé.',
            'date': _dt_iso(incident.write_date),
            'done': True,
        })

    return events


def _status_map(env):
    stages = env['maintenance.stage'].search([])
    xmlids = stages.get_external_id()
    return {
        stage_id: STATUS_BY_XMLID.get(xmlid)
        for stage_id, xmlid in xmlids.items()
        if xmlid in STATUS_BY_XMLID
    }


def _room_label(room):
    if not room:
        return None
    floor = room.floor_id
    building = floor.building_id if floor else None
    parts = []
    if building:
        parts.append(building.name)
    if floor:
        parts.append(f"Étage {floor.number}")
    parts.append(f"Chambre {room.number}")
    return ' · '.join(parts)


def _image_mimetype(data):
    if data.startswith(b'\x89PNG\r\n\x1a\n'):
        return 'image/png'
    if data.startswith(b'\xff\xd8'):
        return 'image/jpeg'
    if data[:4] == b'RIFF' and data[8:12] == b'WEBP':
        return 'image/webp'
    if data[:6] in (b'GIF87a', b'GIF89a'):
        return 'image/gif'
    return 'application/octet-stream'


def _serialize_incident(incident, status_map):
    room = incident.room_id
    equipment = incident.equipment_id
    category = incident.category_id
    photos = incident.photo_ids.filtered('image')
    return {
        'id': incident.id,
        'reference': f"INC-{incident.id:03d}",
        'title': incident.name,
        'detail': incident.detail or '',
        'priority': incident.priority or '0',
        'status': status_map.get(incident.stage_id.id, 'new'),
        'status_label': incident.stage_id.name or '',
        'category': {
            'id': category.id,
            'name': category.name,
        } if category else None,
        'room': {
            'id': room.id,
            'number': room.number,
            'floor': room.floor_id.number if room.floor_id else None,
            'building': room.floor_id.building_id.name if room.floor_id and room.floor_id.building_id else None,
            'label': _room_label(room),
        } if room else None,
        'equipment': {
            'id': equipment.id,
            'name': equipment.name,
        } if equipment else None,
        'photos': [
            {
                'id': photo.id,
                'url': f"/api/incident/photo/{photo.id}",
            }
            for photo in photos
        ],
        'has_image': bool(photos) or bool(incident.incident_image),
        'created_at': _dt_iso(incident.create_date),
    }


class IncidentController(http.Controller):

    @http.route('/api/incident/form', type='http', auth='bearer', methods=['GET'], csrf=False)
    def incident_form(self, **kwargs):
        Building = request.env['iusjc.building']
        Floor = request.env['iusjc.floor']
        Room = request.env['iusjc.room']
        Equipment = request.env['maintenance.equipment']
        Category = request.env['maintenance.equipment.category']

        rooms_by_floor = {}
        for room in Room.search([], order='number asc'):
            floor_id = room.floor_id.id
            if not floor_id:
                continue
            rooms_by_floor.setdefault(floor_id, []).append({
                'id': room.id,
                'number': room.number,
                'label': f"Chambre {room.number}",
            })

        floors_by_building = {}
        for floor in Floor.search([], order='number asc'):
            building_id = floor.building_id.id
            if not building_id:
                continue
            floors_by_building.setdefault(building_id, []).append({
                'id': floor.id,
                'number': floor.number,
                'label': f"Étage {floor.number}",
                'rooms': rooms_by_floor.get(floor.id, []),
            })

        buildings = [
            {
                'id': building.id,
                'name': building.name,
                'floors': floors_by_building.get(building.id, []),
            }
            for building in Building.search([], order='name asc')
        ]

        equipment = [
            {
                'id': item.id,
                'name': item.name,
                'room_id': item.room_id.id or None,
                'category_id': item.category_id.id or None,
            }
            for item in Equipment.search([], order='name asc')
        ]

        categories = [
            {'id': category.id, 'name': category.name}
            for category in Category.search([], order='name asc')
        ]

        return ok({
            'buildings': buildings,
            'equipment': equipment,
            'categories': categories,
            'default_room_id': request.env.user.room_id.id or None,
        })

    @http.route('/api/incident/photo/<int:photo_id>', type='http', auth='bearer', methods=['GET'], csrf=False)
    def incident_photo(self, photo_id, **kwargs):
        photo = request.env['iusjc.incident.photo'].sudo().browse(photo_id)
        if not photo.exists() or not photo.image:
            return fail('photo_not_found', 'Photo introuvable.', 404)

        incident = request.env['maintenance.request'].browse(photo.incident_id.id)
        try:
            incident.check_access('read')
        except AccessError:
            return fail('photo_not_found', 'Photo introuvable.', 404)

        data = base64.b64decode(photo.image)
        mimetype = _image_mimetype(data)
        return request.make_response(
            data,
            headers=[
                ('Content-Type', mimetype),
                ('Content-Disposition', 'inline'),
                ('Cache-Control', 'private, max-age=3600'),
            ],
        )

    @http.route('/api/incident/<int:incident_id>', type='http', auth='bearer', methods=['GET'], csrf=False)
    def incident_detail(self, incident_id, **kwargs):
        incident = request.env['maintenance.request'].browse(incident_id)
        if not incident.exists():
            return fail('incident_not_found', 'Incident introuvable.', 404)
        try:
            incident.check_access('read')
        except AccessError:
            return fail('incident_not_found', 'Incident introuvable.', 404)

        data = _serialize_incident(incident, _status_map(request.env))
        data['history'] = _serialize_history(incident, data['status'])
        return ok(data)

    @http.route('/api/incident', type='http', auth='bearer', methods=['POST', 'GET'], csrf=False)
    def incident_crud(self, **kwargs):
        """GET /api/incident → liste mes incidents
           POST /api/incident → créer un incident (JSON, photos en base64)"""
        if request.httprequest.method == 'POST':
            return self._create_incident()
        return self._list_incidents(kwargs)

    def _list_incidents(self, kwargs):
        status = request.httprequest.args.get('status')
        if status and status not in STATUS_XMLIDS:
            return fail('invalid_status', 'Statut inconnu.', 400)

        domain = [('create_uid', '=', request.env.user.id)]
        if status:
            stage = request.env.ref(STATUS_XMLIDS[status], raise_if_not_found=False)
            if not stage:
                return fail('stage_not_found', 'Étape introuvable.', 500)
            domain.append(('stage_id', '=', stage.id))

        try:
            limit = int(request.httprequest.args.get('limit', 20))
            offset = int(request.httprequest.args.get('offset', 0))
        except (TypeError, ValueError):
            return fail('invalid_pagination', 'Pagination invalide.', 400)
        limit = max(1, min(limit, 100))
        offset = max(0, offset)

        Incident = request.env['maintenance.request']
        total = Incident.search_count(domain)
        incidents = Incident.search(domain, order='create_date desc', limit=limit, offset=offset)

        status_map = _status_map(request.env)
        return ok({
            'items': [_serialize_incident(incident, status_map) for incident in incidents],
            'total': total,
            'limit': limit,
            'offset': offset,
        })

    def _create_incident(self):
        body = request.get_json_data()
        if not body:
            return fail('missing_body', 'Corps JSON manquant.', 400)

        title = (body.get('title') or '').strip()
        if not title:
            return fail('missing_title', 'Le titre est requis.', 400)

        priority = body.get('priority', '0')
        if priority not in ('0', '1', '2', '3'):
            return fail('invalid_priority', 'Priorité invalide. Doit être 0, 1, 2 ou 3.', 400)

        category_id = body.get('category_id')
        if not category_id:
            return fail('missing_category', 'La catégorie est requise.', 400)
        try:
            category_id = int(category_id)
        except (TypeError, ValueError):
            return fail('invalid_category', 'Catégorie invalide.', 400)
        category = request.env['maintenance.equipment.category'].browse(category_id)
        if not category.exists():
            return fail('category_not_found', 'Catégorie introuvable.', 400)

        user = request.env.user
        room = user.room_id
        if not room:
            return fail('no_room', 'Aucune chambre attribuée à cet utilisateur. Veuillez contacter un administrateur.', 400)

        equipment_id = body.get('equipment_id')
        equipment = None
        if equipment_id:
            try:
                equipment_id = int(equipment_id)
            except (TypeError, ValueError):
                return fail('invalid_equipment', 'Équipement invalide.', 400)
            equipment = request.env['maintenance.equipment'].browse(equipment_id)
            if not equipment.exists():
                return fail('equipment_not_found', 'Équipement introuvable.', 400)

        images = body.get('images_base64') or []
        if not isinstance(images, list):
            return fail('invalid_images', 'Format des photos invalide.', 400)
        if len(images) > MAX_IMAGES:
            return fail('too_many_images', f'Vous pouvez joindre au maximum {MAX_IMAGES} photos.', 400)

        image_values = []
        for index, raw in enumerate(images):
            if not isinstance(raw, str) or not raw:
                return fail('invalid_image', 'Photo invalide.', 400)
            if raw.startswith('data:') and ',' in raw:
                raw = raw.split(',', 1)[1]
            try:
                data = base64.b64decode(raw, validate=True)
            except Exception:
                return fail('invalid_image', 'Photo invalide.', 400)
            if len(data) > MAX_IMAGE_SIZE:
                return fail('image_too_large', 'Chaque photo ne doit pas dépasser 5 Mo.', 400)
            if _image_mimetype(data) == 'application/octet-stream':
                return fail('invalid_image', 'Format de photo non pris en charge.', 400)
            image_values.append({
                'image': base64.b64encode(data).decode('ascii'),
                'sequence': index * 10,
            })

        Incident = request.env['maintenance.request']
        Photo = request.env['iusjc.incident.photo']
        vals = {
            'name': title,
            'detail': body.get('detail', '') or '',
            'room_id': room.id,
            'equipment_id': equipment.id if equipment else None,
            'category_id': category.id,
            'priority': priority,
            'create_uid': user.id,
            'stage_id': request.env.ref('iusjc_incidents.stage_iusjc_new').id,
        }

        try:
            with request.env.cr.savepoint():
                incident = Incident.create(vals)
                if image_values:
                    Photo.sudo().create([
                        dict(values, incident_id=incident.id)
                        for values in image_values
                    ])
                incident.invalidate_recordset()
        except Exception:
            _logger.exception("Création d'incident impossible")
            return fail('creation_error', "Erreur lors de la création de l'incident.", 500)

        return ok(_serialize_incident(incident, _status_map(request.env)))