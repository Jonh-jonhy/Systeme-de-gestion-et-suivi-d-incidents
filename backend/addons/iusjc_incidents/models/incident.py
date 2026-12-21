from odoo import models, fields

class IncidentModel(models.Model):
    _inherit = 'maintenance.request'

    detail = fields.Text(string="Détail de l\'incident")
    room_id = fields.Many2one('iusjc.room', string="Chambre", ondelete="restrict", required=True)
    priority = fields.Selection([
        ('0', 'Basse'),
        ('1', 'Moyenne'),
        ('2', 'Haute'),
        ('3', 'Urgente'),
    ],string="Priorité", default='0' )
    incident_image = fields.Image(
        string="Photo",
        max_width=1024,
        max_height=1024
    )