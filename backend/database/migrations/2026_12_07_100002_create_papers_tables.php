<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Past-paper data imported from the old per-subject SQLite files (see `papers:import`). */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('papers', function (Blueprint $table) {
            $table->id();
            $table->string('subject', 40)->index();
            $table->unsignedInteger('year');
            $table->string('title')->nullable();
            $table->string('doc_id')->unique();
            $table->unsignedInteger('question_count')->default(0);
        });

        Schema::create('paper_passages', function (Blueprint $table) {
            $table->id();
            $table->string('subject', 40)->index();
            $table->foreignId('paper_id')->nullable()->constrained('papers')->cascadeOnDelete();
            $table->string('section')->nullable();
            $table->longText('text');
        });

        Schema::create('paper_questions', function (Blueprint $table) {
            $table->id();
            $table->string('subject', 40)->index();
            $table->foreignId('paper_id')->nullable()->constrained('papers')->cascadeOnDelete();
            $table->foreignId('passage_id')->nullable()->constrained('paper_passages')->nullOnDelete();
            $table->unsignedInteger('year')->index();
            $table->integer('number')->nullable();
            $table->string('section')->nullable();
            $table->text('instruction')->nullable();
            $table->longText('question')->nullable();
            $table->longText('options')->nullable();
            $table->string('answer', 8)->nullable();
            $table->longText('explanation')->nullable();
            $table->string('topic')->nullable();
            $table->string('subtopic')->nullable();
            $table->string('local_diagram')->nullable();
            $table->unsignedBigInteger('legacy_id')->nullable();
            $table->index(['subject', 'year']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('paper_questions');
        Schema::dropIfExists('paper_passages');
        Schema::dropIfExists('papers');
    }
};
