from odoo import models, fields

class MaintenanceEquipment(models.Model):
    _inherit = 'maintenance.equipment'

    description = fields.Text(string="Description de l'equipement", default="")
    qr_code = fields.Char(string="code qr de l'equipement")
    state = fields.Selection([
        ('good', 'Bon'),
        ('defective', 'Défectueux'),
        ('in_repair', 'En réparation'),
        ('out_of_service', 'Hors service'),
    ],string="etat", required=True, default="good")
    room_id = fields.Many2one('iusjc.room', string='Chambre', ondelete='set null')