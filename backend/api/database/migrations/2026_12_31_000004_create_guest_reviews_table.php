<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('guest_reviews', function (Blueprint $table): void {
            $table->id();
            $table->string('guest_name', 120);
            $table->string('label', 120)->nullable();
            $table->unsignedTinyInteger('rating')->default(5);
            $table->text('body');
            $table->string('status', 20)->default('hidden')->index();
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
        });

        // The reviews that were already written into the homepage, so they can be managed from the admin.
        $existing = [
            ['Madeline Jennings', 'Guest review', 'We took our 10 year old daughter for her birthday, and she had the best time. Every detail is thought of, from extremely comfortable sheets and pillows to cold coffee creamer in the refrigerator. The location is ideal: a quick half-mile walk to cute shops and King Street, and 10–15 minutes to Sullivan\'s Island or Folly Beach.'],
            ['J.Y.', 'Guest review', 'I was blown away by how luxurious the space felt. I would strongly recommend this spot to anyone that wants the full downtown Charleston experience.'],
            ['L.S.', 'Guest review', 'Our stay here was perfect. It was adorably decorated, very clean, and super comfortable! Would definitely recommend and stay here again.'],
            ['K.O.', 'Guest review', 'The Jonathan J. Wright Inn is one of the best inns I have ever stayed at! Anytime we are back in Charleston, we will without a doubt want to stay here again.'],
            ['R.M.', 'Elliotborough Apartment', 'Wonderful quaint apartment. It has everything one needs for a short or long stay. The location provides easy access to get into and out of downtown or to the beach and has many walkable spots, including coffee, restaurants, and bars.'],
            ['C.D.', 'Cannonborough Suite', 'Exceeded our expectation! We were only in Charleston for one night and this spot made us feel at home. It was super convenient to everything and was extremely clean. Highly recommend booking this suite!'],
        ];
        foreach ($existing as $index => [$name, $label, $body]) {
            DB::table('guest_reviews')->insert([
                'guest_name' => $name, 'label' => $label, 'rating' => 5, 'body' => $body,
                'status' => 'published', 'sort_order' => $index + 1, 'created_at' => now(), 'updated_at' => now(),
            ]);
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('guest_reviews');
    }
};
