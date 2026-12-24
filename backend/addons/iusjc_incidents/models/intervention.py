from odoo import models, fields

class IusjcIntervention(models.Model):
    _name = 'iusjc.intervention'
    _description = 'Intervention generer par un incident'

    _rec_name = 'incident_id'
    incident_id = fields.Many2one('maintenance.request', string="Incident", ondelete="restrict", required=True)
    technician_id = fields.Many2one('res.users', string="Technicien", ondelete="set null")
    manager_id = fields.Many2one('res.users', string="Responsable", ondelete="restrict", required=True)
    assignment_date = fields.Datetime(string="date d'affectation", default=fields.Datetime.now)
    end_date = fields.Datetime(string="Date de fin")
    report = fields.Text(string="Compte rendu")
    diagnosis = fields.Text(string="Diagnostic")
    state = fields.Selection([
        ('assigned', 'Affecté'),
        ('in_progress', 'En cours'),
        ('resolved', 'Résolu'),
    ], string="Etat", default="assigned", required=True)
    result = fields.Selection([
        ('resolved', 'Résolu'),
        ('unresolved', 'Non résolu'),
        ('to_follow_up', 'À poursuivre'),
    ],string="Statut de résolution")