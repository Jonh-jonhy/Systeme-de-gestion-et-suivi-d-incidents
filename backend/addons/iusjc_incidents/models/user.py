from odoo import fields, models

class IusjcUser(models.Model):
    _inherit = 'res.users'

    matricule = fields.Char(string="Matricule")
    speciality = fields.Char(string="Specialite")
    iusjc_role = fields.Selection([
        ('student', 'Étudiant'),
        ('technician', 'Technicien'),
        ('manager', 'Responsable'),
        ('admin', 'Administrateur'),
    ], string="Role")
    room_id = fields.Many2one('iusjc.room', string="Chambre", ondelete="set null")