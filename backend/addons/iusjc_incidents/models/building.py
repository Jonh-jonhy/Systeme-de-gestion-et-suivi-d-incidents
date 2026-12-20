from odoo import models, fields

class IusjcBuilding(models.Model):
    _name = 'iusjc.building'
    _description = 'Bâtiment IUSJC'

    name = fields.Char(string='Nom du batiment', required=True)