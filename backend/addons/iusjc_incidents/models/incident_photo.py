from odoo import models, fields


class IncidentPhoto(models.Model):
    _name = 'iusjc.incident.photo'
    _description = "Photo d'incident"
    _order = 'sequence asc, id asc'

    incident_id = fields.Many2one(
        'maintenance.request',
        string="Incident",
        required=True,
        ondelete='cascade',
        index=True,
    )
    image = fields.Image(
        string="Photo",
        max_width=1024,
        max_height=1024,
        required=True,
    )
    sequence = fields.Integer(string="Ordre", default=10)