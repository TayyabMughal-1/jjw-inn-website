<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class ContactFormTest extends TestCase
{
    private const FORM = ['first' => 'Ann', 'last' => 'Lee', 'email' => 'ann@example.com', 'topic' => 'Booking question', 'message' => "Hello\nIs parking free?"];

    private function sent(): array
    {
        return Mail::mailer('array')->getSymfonyTransport()->messages()->all();
    }

    public function test_message_is_emailed_to_the_inn_with_the_guest_as_reply_address(): void
    {
        config(['mail.contact_to' => 'inn@example.com']);
        $this->postJson('/api/v1/contact', [...self::FORM, 'first' => "Ann\r\nBcc: x@example.com"])->assertOk();

        $mail = $this->sent()[0]->getOriginalMessage();
        $this->assertSame('inn@example.com', $mail->getTo()[0]->getAddress());
        $this->assertSame('ann@example.com', $mail->getReplyTo()[0]->getAddress());
        $this->assertSame([], $mail->getBcc());
        $this->assertStringNotContainsString("\n", $mail->getSubject());
        $this->assertStringContainsString('Is parking free?', $mail->getTextBody());
    }

    public function test_bad_input_and_bots_send_nothing(): void
    {
        $this->postJson('/api/v1/contact', [...self::FORM, 'email' => 'nope'])->assertStatus(422);
        $this->postJson('/api/v1/contact', [...self::FORM, 'message' => ''])->assertStatus(422);
        $this->postJson('/api/v1/contact', [...self::FORM, 'website' => 'http://spam.example'])->assertOk();
        $this->assertCount(0, $this->sent());
    }

    public function test_messages_are_rate_limited(): void
    {
        for ($i = 0; $i < 6; $i++) $this->postJson('/api/v1/contact', self::FORM)->assertOk();
        $this->postJson('/api/v1/contact', self::FORM)->assertStatus(429);
    }
}
