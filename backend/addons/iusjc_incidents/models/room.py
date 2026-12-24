from odoo import models, fields

class IusjcRoom(models.Model):
    _rec_name = 'number'
    _name = 'iusjc.room'
    _description = 'une chambre d\'un niveau'

    number = fields.Char(string="Numero de la chambre", required=True)
    floor_id = fields.Many2one('iusjc.floor', string='Etage', required=True, ondelete='restrict')