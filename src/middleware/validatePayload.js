const Joi = require('joi');

const contactSchema = Joi.object({
  name: Joi.string().max(255),
  primary_email: Joi.string().email(),
  primary_mobile: Joi.string().max(20),
  phones: Joi.object().pattern(Joi.string(), Joi.string()),
  emails: Joi.object().pattern(Joi.string(), Joi.string().email()),
  addresses: Joi.object().pattern(Joi.string(), Joi.string()),
  permanent_address: Joi.string().max(500),
}).min(1);

const webhookPayloadSchema = Joi.object({
  user_contact_id: Joi.string().required(),
  user_id: Joi.string().required(),
  contact: contactSchema.required(),
});

function validatePayload(req, res, next) {
  const { error, value } = webhookPayloadSchema.validate(req.body, {
    abortEarly: false,
    stripUnknown: true,
  });

  if (error) {
    return res.status(400).json({
      status: 'error',
      message: 'Invalid payload',
      details: error.details.map((d) => d.message),
    });
  }

  req.body = value;
  next();
}

module.exports = validatePayload;
