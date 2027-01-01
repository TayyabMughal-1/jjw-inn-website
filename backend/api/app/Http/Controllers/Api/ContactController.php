<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Mail\Message;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;

/** Emails the website's contact form to the inn. Nothing is stored in the database. */
class ContactController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'first' => ['required', 'string', 'max:80'],
            'last' => ['nullable', 'string', 'max:80'],
            'email' => ['required', 'email', 'max:190'],
            'arrival' => ['nullable', 'date_format:Y-m-d'],
            'departure' => ['nullable', 'date_format:Y-m-d'],
            'suite' => ['nullable', 'string', 'max:80'],
            'topic' => ['nullable', 'string', 'max:80'],
            'message' => ['required', 'string', 'max:5000'],
            'website' => ['nullable', 'string', 'max:200'],
        ]);

        // People never see this field. A filled one means a bot, which gets a normal answer and no email.
        if (filled($data['website'] ?? null)) return response()->json(['message' => 'Message sent.']);

        // The log and array mailers deliver nothing, so do not tell a guest that the message was sent.
        if (in_array(config('mail.default'), ['log', 'array'], true) && !app()->runningUnitTests()) {
            Log::error('Contact form: MAIL_MAILER is not set up, so the message was not sent.');

            return response()->json(['message' => 'Email is not set up.'], 503);
        }

        $name = $this->line(trim($data['first'].' '.($data['last'] ?? '')));
        $topic = $this->line($data['topic'] ?? '') ?: 'Message';
        $text = implode("\n", [
            'Name: '.$name,
            'Email: '.$data['email'],
            'Topic: '.$topic,
            'Stay: '.($this->line($data['suite'] ?? '') ?: '-'),
            'Arrival: '.($data['arrival'] ?? '-'),
            'Departure: '.($data['departure'] ?? '-'),
            '',
            $data['message'],
        ]);

        try {
            Mail::raw($text, fn (Message $mail) => $mail
                ->to(config('mail.contact_to'))
                ->replyTo($data['email'], $name)
                ->subject('Website contact form: '.$topic.' from '.$name));
        } catch (Throwable $exception) {
            Log::error('Contact form: the email could not be sent. '.$exception::class);

            return response()->json(['message' => 'The email could not be sent.'], 503);
        }

        return response()->json(['message' => 'Message sent.']);
    }

    private function line(string $value): string
    {
        return trim((string) preg_replace('/\s+/u', ' ', $value));
    }
}
