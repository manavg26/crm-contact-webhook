const { Router } = require('express');
const validatePayload = require('../middleware/validatePayload');
const { upsertContact } = require('../services/contactService');

const router = Router();

/**
 * POST /webhook/contact-updated
 *
 * Receives a CRM contact-update event, validates the payload, persists
 * the contact, records field-level audit logs, and queues a notification.
 */
router.post('/contact-updated', validatePayload, async (req, res) => {
  try {
    const result = await upsertContact(req.body);

    if (result.noChanges) {
      return res.status(200).json({
        status: 'ok',
        message: 'No new data — contact is already up to date.',
      });
    }

    return res.status(200).json({
      status: 'ok',
      message: 'Contact updated successfully.',
      data: {
        userContactId: result.contact.id,
        changedFields: result.changedFields,
      },
    });
  } catch (err) {
    console.error('[Webhook] Error processing contact update:', err);
    return res.status(500).json({
      status: 'error',
      message: 'Internal server error. Contact update failed.',
    });
  }
});

module.exports = router;
