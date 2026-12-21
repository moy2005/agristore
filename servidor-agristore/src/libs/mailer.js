import nodemailer from 'nodemailer';
import { GMAIL_USER, GMAIL_PASS, NODE_ENV } from '../config/env.js';

// En pruebas los correos no se envían: jsonTransport solo los serializa.
export const transporter =
    NODE_ENV === 'test'
        ? nodemailer.createTransport({ jsonTransport: true })
        : nodemailer.createTransport({
              service: 'gmail',
              auth: {
                  user: GMAIL_USER,
                  pass: GMAIL_PASS,
              },
          });
