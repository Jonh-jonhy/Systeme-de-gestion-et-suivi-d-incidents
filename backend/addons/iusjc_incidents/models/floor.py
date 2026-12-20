from odoo import models, fields

class IusjcFloor(models.Model):
    _name = 'iusjc.floor'
    _description = 'Etage d\'un batiment'

    number = fields.Char(string="Numero de l\'etage", required=True)
    building_id = fields.Many2one('iusjc.building', string="Batiment", required=True, ondelete='restrict')